/**
 * Dithering Effect - WebGL Implementation
 * Adapted from React component instructions to Vanilla JS
 * Emulates @paper-design/shaders-react Dithering type="4x4"
 */

class DitheringEffect {
    constructor(canvasId, options = {}) {
        this.canvas = document.getElementById(canvasId);
        if (!this.canvas) {
            console.error(`Canvas with id "${canvasId}" not found`);
            return;
        }

        this.gl = this.canvas.getContext('webgl');
        if (!this.gl) {
            console.error('WebGL not supported');
            return;
        }

        // Configuration - Dark Mode Dithering Colors
        // Front: #EC4E02 (Deep Orange from instructions)
        this.colorFront = options.colorFront || [0.925, 0.306, 0.008];
        this.speed = options.speed || 0.2;

        this.program = null;
        this.startTime = Date.now();
        this.running = false;

        this.init();
    }

    init() {
        this.resize();
        window.addEventListener('resize', () => this.resize());
        this.createShaders();

        if (this.program) {
            this.running = true;
            requestAnimationFrame(() => this.render());
        }
    }

    resize() {
        // Handle High DPI displays
        const dpr = window.devicePixelRatio || 1;
        const rect = this.canvas.getBoundingClientRect();

        this.canvas.width = rect.width * dpr;
        this.canvas.height = rect.height * dpr;

        this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    }

    createShaders() {
        const vertexShaderSource = `
            attribute vec2 position;
            void main() {
                gl_Position = vec4(position, 0.0, 1.0);
            }
        `;

        const fragmentShaderSource = `
            precision highp float;
            
            uniform float u_time;
            uniform vec2 u_resolution;
            uniform vec3 u_colorFront;
            
            // Simplex noise functions
            vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
            vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
            vec3 permute(vec3 x) { return mod289(((x*34.0)+1.0)*x); }

            float snoise(vec2 v) {
                const vec4 C = vec4(0.211324865405187,  // (3.0-sqrt(3.0))/6.0
                                  0.366025403784439,  // 0.5*(sqrt(3.0)-1.0)
                                  -0.577350269189626,  // -1.0 + 2.0 * C.x
                                  0.024390243902439); // 1.0 / 41.0
                vec2 i  = floor(v + dot(v, C.yy) );
                vec2 x0 = v - i + dot(i, C.xx);
                vec2 i1;
                i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
                vec4 x12 = x0.xyxy + C.xxzz;
                x12.xy -= i1;
                i = mod289(i); // Avoid truncation effects in permutation
                vec3 p = permute( permute( i.y + vec3(0.0, i1.y, 1.0 ))
                    + i.x + vec3(0.0, i1.x, 1.0 ));
                vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy), dot(x12.zw,x12.zw)), 0.0);
                m = m*m ;
                m = m*m ;
                vec3 x = 2.0 * fract(p * C.www) - 1.0;
                vec3 h = abs(x) - 0.5;
                vec3 ox = floor(x + 0.5);
                vec3 a0 = x - ox;
                m *= 1.79284291400159 - 0.85373472095314 * ( a0*a0 + h*h );
                vec3 g;
                g.x  = a0.x  * x0.x  + h.x  * x0.y;
                g.yz = a0.yz * x12.xz + h.yz * x12.yw;
                return 130.0 * dot(m, g);
            }

            void main() {
                vec2 st = gl_FragCoord.xy/u_resolution.xy;
                st.x *= u_resolution.x/u_resolution.y;
                
                float t = u_time * 0.3;
                
                // Warp noise generation
                vec2 q = vec2(0.);
                q.x = snoise(st + vec2(0.0, t*0.2));
                q.y = snoise(st + vec2(1.0, t*0.2));
                
                vec2 r = vec2(0.);
                r.x = snoise(st + 1.0*q + vec2(1.7, 9.2) + 0.15*t);
                r.y = snoise(st + 1.0*q + vec2(8.3, 2.8) + 0.126*t);
                
                float f = snoise(st + r);
                
                // Map noise to 0-1 range roughly
                float val = smoothstep(-0.2, 0.8, f);

                // Checkboard / Bayer Matrix 4x4 emulation
                // We use pixel coordinates to determine the threshold
                // 4x4 Bayer Matrix
                //  0  8  2 10
                // 12  4 14  6
                //  3 11  1  9
                // 15  7 13  5
                // Dividing by 16 to get 0..1 range
                
                int x = int(mod(gl_FragCoord.x, 4.0));
                int y = int(mod(gl_FragCoord.y, 4.0));
                float threshold = 0.0;
                
                if (x == 0) {
                    if (y == 0) threshold = 0.0/16.0; else if (y == 1) threshold = 12.0/16.0; else if (y == 2) threshold = 3.0/16.0; else threshold = 15.0/16.0;
                } else if (x == 1) {
                    if (y == 0) threshold = 8.0/16.0; else if (y == 1) threshold = 4.0/16.0; else if (y == 2) threshold = 11.0/16.0; else threshold = 7.0/16.0;
                } else if (x == 2) {
                    if (y == 0) threshold = 2.0/16.0; else if (y == 1) threshold = 14.0/16.0; else if (y == 2) threshold = 1.0/16.0; else threshold = 13.0/16.0;
                } else {
                    if (y == 0) threshold = 10.0/16.0; else if (y == 1) threshold = 6.0/16.0; else if (y == 2) threshold = 9.0/16.0; else threshold = 5.0/16.0;
                }
                
                // Apply Dithering
                // If value < threshold, pixel is OFF (transparent/black). If val > threshold, pixel is ON (colored).
                // We add a bit of bias to make sure it's not too sparse
                
                float dithered = step(threshold, val * 1.2); 
                
                // Color output
                // The instructions use "mix-blend-screen" in CSS.
                // We output the color where dithered is 1.0
                
                vec3 color = u_colorFront * dithered;
                float alpha = dithered; 
                
                // Soft fade edges using the noise value directly
                float fade = smoothstep(0.1, 0.4, f + 0.2);
                alpha *= fade;

                gl_FragColor = vec4(color, alpha);
            }
        `;

        const vertexShader = this.createShader(this.gl.VERTEX_SHADER, vertexShaderSource);
        const fragmentShader = this.createShader(this.gl.FRAGMENT_SHADER, fragmentShaderSource);

        if (!vertexShader || !fragmentShader) return;

        this.program = this.createProgram(vertexShader, fragmentShader);
        this.gl.useProgram(this.program);

        const positionBuffer = this.gl.createBuffer();
        this.gl.bindBuffer(this.gl.ARRAY_BUFFER, positionBuffer);
        this.gl.bufferData(this.gl.ARRAY_BUFFER, new Float32Array([
            -1, -1, 1, -1, -1, 1,
            -1, 1, 1, -1, 1, 1,
        ]), this.gl.STATIC_DRAW);

        const positionAttributeLocation = this.gl.getAttribLocation(this.program, "position");
        this.gl.enableVertexAttribArray(positionAttributeLocation);
        this.gl.vertexAttribPointer(positionAttributeLocation, 2, this.gl.FLOAT, false, 0, 0);
    }

    createShader(type, source) {
        const shader = this.gl.createShader(type);
        this.gl.shaderSource(shader, source);
        this.gl.compileShader(shader);
        if (!this.gl.getShaderParameter(shader, this.gl.COMPILE_STATUS)) {
            console.error(this.gl.getShaderInfoLog(shader));
            this.gl.deleteShader(shader);
            return null;
        }
        return shader;
    }

    createProgram(vertexShader, fragmentShader) {
        const program = this.gl.createProgram();
        this.gl.attachShader(program, vertexShader);
        this.gl.attachShader(program, fragmentShader);
        this.gl.linkProgram(program);
        if (!this.gl.getProgramParameter(program, this.gl.LINK_STATUS)) {
            console.error(this.gl.getProgramInfoLog(program));
            return null;
        }
        return program;
    }

    render() {
        if (!this.running) return;

        const time = (Date.now() - this.startTime) * 0.001 * this.speed;

        this.gl.uniform1f(this.gl.getUniformLocation(this.program, "u_time"), time);
        this.gl.uniform2f(this.gl.getUniformLocation(this.program, "u_resolution"), this.canvas.width, this.canvas.height);

        // Pass front color (Orange)
        this.gl.uniform3f(this.gl.getUniformLocation(this.program, "u_colorFront"), this.colorFront[0], this.colorFront[1], this.colorFront[2]);

        this.gl.drawArrays(this.gl.TRIANGLES, 0, 6);

        requestAnimationFrame(() => this.render());
    }
}

export default DitheringEffect;
