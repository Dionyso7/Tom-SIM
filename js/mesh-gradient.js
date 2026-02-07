/**
 * Mesh Gradient Background - WebGL Implementation
 * Updated with Domain Warping for "Wave that turns and moves" effect
 */

class MeshGradient {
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

        // Colors from user request
        this.colors = options.colors || ["#72b9bb", "#b5d9d9", "#ffd1bd", "#ffebe0", "#8cc5b8", "#dbf4a4"];

        // Parameters to control the "wave" feeling
        this.speed = options.speed || 0.42;

        this.program = null;
        this.startTime = Date.now();
        this.running = false;

        this.init();
    }

    hexToRgb(hex) {
        const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
        return result ? [
            parseInt(result[1], 16) / 255,
            parseInt(result[2], 16) / 255,
            parseInt(result[3], 16) / 255
        ] : [0, 0, 0];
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
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
        this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    }

    createShaders() {
        const vertexShaderSource = `
            attribute vec2 position;
            void main() {
                gl_Position = vec4(position, 0.0, 1.0);
            }
        `;

        // Fragment Shader: Domain Warping (FBM)
        // This technique creates the "swirly", "oil-like", "turning wave" effect.
        const fragmentShaderSource = `
            precision highp float;
            
            uniform float u_time;
            uniform vec2 u_resolution;
            uniform vec3 u_colors[6];
            
            // --- Noise Functions ---
            
            float random (in vec2 _st) {
                return fract(sin(dot(_st.xy, vec2(12.9898,78.233))) * 43758.5453123);
            }

            // Based on Morgan McGuire @morgan3d
            // https://www.shadertoy.com/view/4dS3Wd
            float noise (in vec2 _st) {
                vec2 i = floor(_st);
                vec2 f = fract(_st);

                // Four corners in 2D of a tile
                float a = random(i);
                float b = random(i + vec2(1.0, 0.0));
                float c = random(i + vec2(0.0, 1.0));
                float d = random(i + vec2(1.0, 1.0));

                vec2 u = f * f * (3.0 - 2.0 * f);

                return mix(a, b, u.x) +
                        (c - a)* u.y * (1.0 - u.x) +
                        (d - b) * u.x * u.y;
            }

            #define NUM_OCTAVES 5

            float fbm ( in vec2 _st) {
                float v = 0.0;
                float a = 0.5;
                vec2 shift = vec2(100.0);
                // Rotate to reduce axial bias
                mat2 rot = mat2(cos(0.5), sin(0.5),
                                -sin(0.5), cos(0.50));
                for (int i = 0; i < NUM_OCTAVES; ++i) {
                    v += a * noise(_st);
                    _st = rot * _st * 2.0 + shift;
                    a *= 0.5;
                }
                return v;
            }

            void main() {
                vec2 st = gl_FragCoord.xy/u_resolution.xy;
                // Aspect ratio correction
                st.x *= u_resolution.x/u_resolution.y;

                // Slow down time
                float t = u_time * 0.2;

                // --- DOMAIN WARPING ---
                // The coordinates (q) are displaced by fbm noise
                vec2 q = vec2(0.);
                q.x = fbm( st + 0.00*t);
                q.y = fbm( st + vec2(1.0));

                // The second displacement (r) is displaced by q
                vec2 r = vec2(0.);
                r.x = fbm( st + 1.0*q + vec2(1.7,9.2)+ 0.15*t );
                r.y = fbm( st + 1.0*q + vec2(8.3,2.8)+ 0.126*t);

                // The final noise value (f) depends on r
                float f = fbm(st + r);

                // --- COLOR MAPPING ---
                // We map the noise value 'f' (and intermediate 'q'/'r') to our colors.
                // This creates complex, turning color transitions.
                
                vec3 color = mix(u_colors[0], u_colors[1], clamp((f*f)*4.0, 0.0, 1.0));
                color = mix(color, u_colors[2], clamp(length(q), 0.0, 1.0));
                color = mix(color, u_colors[3], clamp(length(r.x), 0.0, 1.0));
                
                // Add highlights based on the "turning" parts
                color = mix(color, u_colors[4], clamp(length(r.y), 0.0, 0.5)); // darker accent
                color = mix(color, u_colors[5], clamp(r.x*r.y, 0.0, 1.0)); // lighter accent

                
                // Add the smooth "wave" feel by enhancing contrast slightly on the curves
                color = (color * color * (3.0 - 2.0 * color)); // Smoothstep-like easing

                gl_FragColor = vec4(color, 1.0);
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

        const colorLocation = this.gl.getUniformLocation(this.program, "u_colors");
        const flatColors = [];
        this.colors.forEach(hex => flatColors.push(...this.hexToRgb(hex)));
        this.gl.uniform3fv(colorLocation, new Float32Array(flatColors));

        this.gl.drawArrays(this.gl.TRIANGLES, 0, 6);

        requestAnimationFrame(() => this.render());
    }
}

export default MeshGradient;
