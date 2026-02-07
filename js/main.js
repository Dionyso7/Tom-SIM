import MeshGradient from './mesh-gradient.js';

/**
 * Arooth - Premium Interactive Experience
 * All animations and interactions
 */



// ==================== HERO ANIMATION ====================
class HeroAnimation {
    constructor() {
        this.container = document.getElementById('hero-container');
        this.scene = document.getElementById('hero-scene');
        this.pill = document.getElementById('hero-o-pill');
        this.letterO = document.querySelector('.letter-o');
        this.finalLayout = document.getElementById('hero-final-layout');

        this.progress = 0;
        this.targetProgress = 0;
        this.smoothing = 0.06;

        // Pill dimensions from CSS
        this.pillInitialWidth = 0;
        this.pillInitialHeight = 0;

        this.init();
    }

    init() {
        // Get initial pill dimensions from CSS
        const styles = getComputedStyle(document.documentElement);
        this.pillInitialWidth = parseFloat(styles.getPropertyValue('--pill-initial-width')) || 180;
        this.pillInitialHeight = parseFloat(styles.getPropertyValue('--pill-initial-height')) || 100;

        // Position pill initially
        this.positionPill(0);

        window.addEventListener('scroll', () => this.onScroll(), { passive: true });
        window.addEventListener('resize', () => this.positionPill(this.progress), { passive: true });
        this.animate();
    }

    onScroll() {
        if (!this.container) return;
        const rect = this.container.getBoundingClientRect();
        const scrollableHeight = rect.height - window.innerHeight;
        this.targetProgress = Math.max(0, Math.min(1, -rect.top / scrollableHeight));
    }

    animate() {
        const diff = this.targetProgress - this.progress;
        if (Math.abs(diff) > 0.0001) {
            this.progress += diff * this.smoothing;
            this.updateProgress(this.progress);
        }
        requestAnimationFrame(() => this.animate());
    }

    positionPill(progress) {
        if (!this.pill || !this.letterO || !this.scene) return;

        // Get the position of the letter O placeholder
        const letterRect = this.letterO.getBoundingClientRect();
        const sceneRect = this.scene.getBoundingClientRect();

        // Calculate center position of the O letter relative to the scene
        const letterCenterX = letterRect.left + letterRect.width / 2 - sceneRect.left;
        const letterCenterY = letterRect.top + letterRect.height / 2 - sceneRect.top;

        // Calculate dimensions based on progress - FULL PAGE
        const targetWidth = window.innerWidth; // 100vw - full page
        const targetHeight = window.innerHeight; // 100vh

        const currentWidth = this.pillInitialWidth + progress * (targetWidth - this.pillInitialWidth);
        const currentHeight = this.pillInitialHeight + progress * (targetHeight - this.pillInitialHeight);

        // Calculate position: start at letter O, move to center as it expands
        const targetX = window.innerWidth / 2; // Final position: center
        const targetY = window.innerHeight / 2;

        const currentX = letterCenterX + progress * (targetX - letterCenterX);
        const currentY = letterCenterY + progress * (targetY - letterCenterY);

        // Calculate border radius
        const pillBorderRadius = 100; // From CSS variable
        const currentBorderRadius = pillBorderRadius * (1 - progress);

        // Apply styles
        this.pill.style.left = `${currentX}px`;
        this.pill.style.top = `${currentY}px`;
        this.pill.style.width = `${currentWidth}px`;
        this.pill.style.height = `${currentHeight}px`;
        this.pill.style.borderRadius = `${currentBorderRadius}px`;
    }

    updateProgress(progress) {
        if (this.scene) {
            this.scene.style.setProperty('--progress', progress.toFixed(4));
        }
        document.documentElement.style.setProperty('--progress', progress.toFixed(4));

        if (this.finalLayout) {
            this.finalLayout.classList.toggle('active', progress > 0.7);
        }

        // Position pill dynamically
        this.positionPill(progress);
        this.applyPillStyles(progress);
    }

    applyPillStyles(progress) {
        const keyframes = [
            { p: 0.00, borderOpacity: 1.0, bgOpacity: 0.35 },
            { p: 0.30, borderOpacity: 0.9, bgOpacity: 0.3 },
            { p: 0.60, borderOpacity: 0.4, bgOpacity: 0.1 },
            { p: 1.00, borderOpacity: 0.0, bgOpacity: 0.0 }
        ];

        let prev = keyframes[0];
        let next = keyframes[keyframes.length - 1];

        for (let i = 0; i < keyframes.length - 1; i++) {
            if (progress >= keyframes[i].p && progress <= keyframes[i + 1].p) {
                prev = keyframes[i];
                next = keyframes[i + 1];
                break;
            }
        }

        const t = (progress - prev.p) / (next.p - prev.p) || 0;
        const easeT = 1 - Math.pow(1 - t, 3);
        const lerp = (a, b, t) => a + (b - a) * t;

        const borderOpacity = lerp(prev.borderOpacity, next.borderOpacity, easeT);
        const bgOpacity = lerp(prev.bgOpacity, next.bgOpacity, easeT);

        if (this.pill) {
            this.pill.style.borderColor = `rgba(30, 58, 138, ${borderOpacity})`;
            this.pill.style.backgroundColor = `rgba(147, 197, 253, ${bgOpacity})`;
        }
    }
}

// ==================== SCROLL REVEAL ====================
class ScrollReveal {
    constructor() {
        this.elements = document.querySelectorAll('.reveal-on-scroll');
        this.init();
    }

    init() {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('revealed');
                }
            });
        }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });

        this.elements.forEach(el => observer.observe(el));
    }
}

// ==================== COUNTER ANIMATION ====================
class CounterAnimation {
    constructor() {
        this.counters = document.querySelectorAll('.counter');
        this.init();
    }

    init() {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting && !entry.target.classList.contains('counted')) {
                    this.animateCounter(entry.target);
                    entry.target.classList.add('counted');
                }
            });
        }, { threshold: 0.5 });

        this.counters.forEach(counter => observer.observe(counter));
    }

    animateCounter(element) {
        const target = parseInt(element.dataset.target);
        const duration = 2000;
        const start = performance.now();

        const update = (currentTime) => {
            const elapsed = currentTime - start;
            const progress = Math.min(elapsed / duration, 1);

            // Ease out cubic
            const easeProgress = 1 - Math.pow(1 - progress, 3);
            const current = Math.round(easeProgress * target);

            element.textContent = current;

            if (progress < 1) {
                requestAnimationFrame(update);
            }
        };

        requestAnimationFrame(update);
    }
}

// ==================== 3D TILT EFFECT ====================
class TiltEffect {
    constructor() {
        this.cards = document.querySelectorAll('.tilt-card');
        this.init();
    }

    init() {
        this.cards.forEach(card => {
            card.addEventListener('mousemove', (e) => this.handleMove(e, card));
            card.addEventListener('mouseleave', (e) => this.handleLeave(e, card));
        });
    }

    handleMove(e, card) {
        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const centerX = rect.width / 2;
        const centerY = rect.height / 2;

        const rotateX = (y - centerY) / centerY * -8;
        const rotateY = (x - centerX) / centerX * 8;

        card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(1.02)`;
    }

    handleLeave(e, card) {
        card.style.transform = 'perspective(1000px) rotateX(0) rotateY(0) scale(1)';
    }
}

// ==================== MAGNETIC BUTTONS ====================
class MagneticButtons {
    constructor() {
        this.buttons = document.querySelectorAll('.magnetic-btn');
        this.init();
    }

    init() {
        this.buttons.forEach(btn => {
            btn.addEventListener('mousemove', (e) => this.handleMove(e, btn));
            btn.addEventListener('mouseleave', (e) => this.handleLeave(e, btn));
        });
    }

    handleMove(e, btn) {
        const rect = btn.getBoundingClientRect();
        const x = e.clientX - rect.left - rect.width / 2;
        const y = e.clientY - rect.top - rect.height / 2;

        btn.style.transform = `translate(${x * 0.2}px, ${y * 0.2}px)`;
    }

    handleLeave(e, btn) {
        btn.style.transform = 'translate(0, 0)';
    }
}

// ==================== HORIZONTAL SCROLL ====================
class HorizontalScroll {
    constructor() {
        this.container = document.querySelector('.works-scroll-container');
        this.track = document.querySelector('.works-track');
        this.init();
    }

    init() {
        if (!this.container || !this.track) return;

        // Enable drag scroll
        let isDown = false;
        let startX;
        let scrollLeft;

        this.container.addEventListener('mousedown', (e) => {
            isDown = true;
            this.container.style.cursor = 'grabbing';
            startX = e.pageX - this.container.offsetLeft;
            scrollLeft = this.container.scrollLeft;
        });

        this.container.addEventListener('mouseleave', () => {
            isDown = false;
            this.container.style.cursor = 'grab';
        });

        this.container.addEventListener('mouseup', () => {
            isDown = false;
            this.container.style.cursor = 'grab';
        });

        this.container.addEventListener('mousemove', (e) => {
            if (!isDown) return;
            e.preventDefault();
            const x = e.pageX - this.container.offsetLeft;
            const walk = (x - startX) * 2;
            this.container.scrollLeft = scrollLeft - walk;
        });

        // Initial cursor
        this.container.style.cursor = 'grab';
    }
}

// ==================== PRICING TOGGLE ====================
class PricingToggle {
    constructor() {
        this.toggle = document.getElementById('billing-toggle');
        this.priceAmounts = document.querySelectorAll('.price-amount');
        this.billingTexts = document.querySelectorAll('.plan-billing');
        this.toggleLabels = document.querySelectorAll('.toggle-label');
        this.isYearly = false;
        this.init();
    }

    init() {
        if (!this.toggle) return;

        this.toggle.addEventListener('click', () => this.handleToggle());
    }

    handleToggle() {
        this.isYearly = !this.isYearly;

        // Toggle button state
        this.toggle.classList.toggle('active', this.isYearly);

        // Update labels active state
        this.toggleLabels.forEach((label, index) => {
            if (index === 0) {
                label.dataset.active = !this.isYearly;
            } else {
                label.dataset.active = this.isYearly;
            }
        });

        // Animate price changes
        this.priceAmounts.forEach(amount => {
            const monthly = parseInt(amount.dataset.monthly);
            const yearly = parseInt(amount.dataset.yearly);
            const targetValue = this.isYearly ? yearly : monthly;

            // Add animation class
            amount.classList.add('animating');

            // Animate the number
            this.animateNumber(amount, parseInt(amount.textContent), targetValue, 400);

            // Remove animation class after delay
            setTimeout(() => {
                amount.classList.remove('animating');
            }, 400);
        });

        // Update billing text
        this.billingTexts.forEach(text => {
            text.textContent = this.isYearly ? 'billed annually' : 'billed monthly';
        });
    }

    animateNumber(element, start, end, duration) {
        const startTime = performance.now();

        const update = (currentTime) => {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);

            // Ease out cubic
            const easeProgress = 1 - Math.pow(1 - progress, 3);
            const current = Math.round(start + (end - start) * easeProgress);

            element.textContent = current;

            if (progress < 1) {
                requestAnimationFrame(update);
            }
        };

        requestAnimationFrame(update);
    }
}

// ==================== SMOOTH SCROLL LINKS ====================
class SmoothScroll {
    constructor() {
        this.init();
    }

    init() {
        document.querySelectorAll('a[href^="#"]').forEach(anchor => {
            anchor.addEventListener('click', (e) => {
                const href = anchor.getAttribute('href');
                if (href === '#') return;

                const target = document.querySelector(href);
                if (target) {
                    e.preventDefault();
                    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
            });
        });
    }
}

// ==================== NAVBAR SCROLL EFFECT ====================
class NavbarScroll {
    constructor() {
        this.navbar = document.getElementById('navbar');
        this.lastScroll = 0;
        this.init();
    }

    init() {
        if (!this.navbar) return;

        window.addEventListener('scroll', () => {
            const currentScroll = window.pageYOffset;
            this.lastScroll = currentScroll;
        }, { passive: true });
    }
}

// ==================== TEXT MORPHING ====================
class TextMorphing {
    constructor() {
        this.texts = ['REAL RESULTS', 'MODERN DESIGN', 'CREATIVE VISION', 'DIGITAL EXCELLENCE'];
        this.morphTime = 1.5;
        this.cooldownTime = 1;

        this.text1 = document.querySelector('.morph-text-1');
        this.text2 = document.querySelector('.morph-text-2');

        this.textIndex = this.texts.length - 1;
        this.time = new Date();
        this.morph = 0;
        this.cooldown = this.cooldownTime;

        this.init();
    }

    init() {
        if (!this.text1 || !this.text2) return;

        // Set initial text
        this.text1.textContent = this.texts[this.textIndex % this.texts.length];
        this.text2.textContent = this.texts[(this.textIndex + 1) % this.texts.length];

        this.animate();
    }

    setMorph(fraction) {
        if (!this.text1 || !this.text2) return;

        // Text 2 (incoming text) - becomes visible
        this.text2.style.filter = `blur(${Math.min(8 / fraction - 8, 100)}px)`;
        this.text2.style.opacity = `${Math.pow(fraction, 0.4) * 100}%`;

        // Text 1 (outgoing text) - fades out
        const inverseFraction = 1 - fraction;
        this.text1.style.filter = `blur(${Math.min(8 / inverseFraction - 8, 100)}px)`;
        this.text1.style.opacity = `${Math.pow(inverseFraction, 0.4) * 100}%`;
    }

    doCooldown() {
        this.morph = 0;
        if (!this.text1 || !this.text2) return;

        this.text2.style.filter = '';
        this.text2.style.opacity = '100%';
        this.text1.style.filter = '';
        this.text1.style.opacity = '0%';
    }

    doMorph() {
        this.morph -= this.cooldown;
        this.cooldown = 0;

        let fraction = this.morph / this.morphTime;

        if (fraction > 1) {
            this.cooldown = this.cooldownTime;
            fraction = 1;
        }

        this.setMorph(fraction);
    }

    animate() {
        requestAnimationFrame(() => this.animate());

        const newTime = new Date();
        const shouldIncrementIndex = this.cooldown > 0;
        const dt = (newTime.getTime() - this.time.getTime()) / 1000;
        this.time = newTime;

        this.cooldown -= dt;

        if (this.cooldown <= 0) {
            if (shouldIncrementIndex) {
                this.textIndex = (this.textIndex + 1) % this.texts.length;

                if (this.text1 && this.text2) {
                    this.text1.textContent = this.texts[this.textIndex % this.texts.length];
                    this.text2.textContent = this.texts[(this.textIndex + 1) % this.texts.length];
                }
            }
            this.doMorph();
        } else {
            this.doCooldown();
        }
    }
}

// ==================== DESIGN HERO ANIMATION ====================
class DesignHeroAnimation {
    constructor() {
        this.gradient = document.getElementById('design-hero-gradient');
        this.ctas = document.getElementById('design-hero-ctas');
        this.section = document.querySelector('.design-hero-section');
        this.init();
    }

    init() {
        if (!this.section) return;

        // Observe section entering viewport
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    this.animateIn();
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.2 });

        observer.observe(this.section);
    }

    animateIn() {
        // Animate gradient
        if (this.gradient) {
            this.gradient.classList.add('animated');
        }

        // Animate CTAs with stagger
        if (this.ctas) {
            this.ctas.classList.add('revealed');
        }
    }
}

// ==================== WARP TESTIMONIALS (Awwwards 2026) ====================
class WarpTestimonials {
    constructor() {
        this.section = document.querySelector('.testimonials-section-warp');
        this.stickyContainer = document.querySelector('.warp-sticky-container');
        this.cards = document.querySelectorAll('.warp-card-container');
        this.progressBar = document.querySelector('.progress-bar');

        this.progress = 0;
        this.targetProgress = 0;
        this.smoothing = 0.08;

        this.mouse = { x: 0, y: 0 };
        this.targetMouse = { x: 0, y: 0 };

        this.init();
    }

    init() {
        if (!this.section || !this.cards.length) return;

        // Set initial random positions for organic feel
        this.cards.forEach((card, index) => {
            // Random X/Y scatter
            const randomX = (Math.random() - 0.5) * 60; // +/- 30%
            const randomY = (Math.random() - 0.5) * 40; // +/- 20%
            const randomRotate = (Math.random() - 0.5) * 10; // +/- 5deg

            card.style.setProperty('--random-x', `${randomX}%`);
            card.style.setProperty('--random-y', `${randomY}%`);
            card.style.setProperty('--random-rotate', `${randomRotate}deg`);

            // Initial transform
            this.updateCard(card, 0);
        });

        window.addEventListener('scroll', () => this.onScroll(), { passive: true });
        window.addEventListener('mousemove', (e) => this.onMouseMove(e), { passive: true });
        this.animate();
    }

    onScroll() {
        if (!this.section) return;
        const rect = this.section.getBoundingClientRect();
        const viewportHeight = window.innerHeight;
        const totalHeight = rect.height - viewportHeight;

        // Calculate progress (0 to 1)
        let rawProgress = -rect.top / totalHeight;
        this.targetProgress = Math.max(0, Math.min(1, rawProgress));
    }

    onMouseMove(e) {
        this.targetMouse.x = (e.clientX / window.innerWidth - 0.5) * 2; // -1 to 1
        this.targetMouse.y = (e.clientY / window.innerHeight - 0.5) * 2;
    }

    animate() {
        // Smooth scroll progress
        const diff = this.targetProgress - this.progress;
        if (Math.abs(diff) > 0.0001) {
            this.progress += diff * this.smoothing;
        }

        // Smooth mouse
        this.mouse.x += (this.targetMouse.x - this.mouse.x) * 0.1;
        this.mouse.y += (this.targetMouse.y - this.mouse.y) * 0.1;

        // Update Progress Bar
        if (this.progressBar) {
            this.progressBar.style.width = `${this.progress * 100}%`;
        }

        // Animate Cards
        this.cards.forEach((card, index) => {
            this.updateCard(card, this.progress);
        });

        requestAnimationFrame(() => this.animate());
    }

    updateCard(card, progress) {
        const offset = parseFloat(card.dataset.offset) || 0;
        const speed = parseFloat(card.dataset.speed) || 1;

        // REVISED VISIBILITY LOGIC
        // Previous logic kept them too far away (-1500)

        const travelDistance = 3500; // Increased travel distance to cover the view time
        const startZ = -1000; // Closer start

        let zPos = startZ + (progress * travelDistance * speed) + offset;

        let opacity = 0;
        let blur = 0;
        let scale = 1;

        // Visibility Segments
        // 1. Far away: < -800
        // 2. Approaching: -800 to -200
        // 3. Clear view: -200 to 400
        // 4. Passing: 400 to 1000

        if (zPos < -1500) {
            opacity = 0;
        } else if (zPos < -200) {
            // Fading in
            // Map -1500...-200 to 0...1 opacity
            opacity = (zPos + 1500) / 1300;
            opacity = Math.max(0.2, opacity); // Ensure at least 20% visible if in range
        } else if (zPos < 400) {
            // Full visibility
            opacity = 1;
        } else if (zPos < 1000) {
            // Fading out
            opacity = 1 - ((zPos - 400) / 600);
            blur = (zPos - 400) / 30;
            scale = 1 + ((zPos - 400) / 500);
        } else {
            opacity = 0;
        }

        // Clamp opacity
        opacity = Math.max(0, Math.min(1, opacity));

        // Transforms
        const x = `calc(-50% + var(--random-x) + ${this.mouse.x * 30}px)`;
        const y = `calc(-50% + var(--random-y) + ${this.mouse.y * 30}px)`;
        const rotate = `rotate(var(--random-rotate)) rotateX(${this.mouse.y * -5}deg) rotateY(${this.mouse.x * 5}deg)`;

        card.style.transform = `translate3d(${x}, ${y}, ${zPos}px) ${rotate} scale(${scale})`;
        card.style.opacity = opacity;
        card.style.filter = `blur(${blur}px)`;

        // Interactions
        card.style.pointerEvents = (opacity > 0.6 && zPos < 500) ? 'auto' : 'none';
    }


}

document.addEventListener('DOMContentLoaded', () => {
    // Core animations
    window.heroAnimation = new HeroAnimation();
    window.scrollReveal = new ScrollReveal();
    window.counterAnimation = new CounterAnimation();

    // Interactive effects
    window.tiltEffect = new TiltEffect();
    window.magneticButtons = new MagneticButtons();
    window.horizontalScroll = new HorizontalScroll();
    window.pricingToggle = new PricingToggle();

    // Navigation
    window.smoothScroll = new SmoothScroll();
    window.navbarScroll = new NavbarScroll();

    console.log('🚀 Arooth Premium Experience initialized');

    // Text Morphing
    window.textMorphing = new TextMorphing();

    // Design Hero Section Animation
    window.designHeroAnimation = new DesignHeroAnimation();

    // Testimonials Warp (NEW)
    window.warpTestimonials = new WarpTestimonials();

    // Initialize Mesh Gradient
    if (document.getElementById('hero-canvas')) {
        window.meshGradient = new MeshGradient('hero-canvas', {
            colors: ["#72b9bb", "#b5d9d9", "#ffd1bd", "#ffebe0", "#8cc5b8", "#dbf4a4"],
            speed: 0.42,
            distortion: 0.8,
            swirl: 0.6
        });
    }

    // Initialize Dithering Effect
    if (document.getElementById('dithering-canvas')) {
        import('./dithering-effect.js').then(module => {
            const DitheringEffect = module.default;
            window.ditheringEffect = new DitheringEffect('dithering-canvas', {
                colorFront: [1.0, 0.42, 0.0], // Orange #ff6b00
                colorBack: [0.0, 0.0, 0.0, 0.0], // Transparent
                speed: 0.2
            });
        }).catch(err => console.error('Failed to load DitheringEffect:', err));
    }
});
