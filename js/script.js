const pageTop = document.querySelector('.page-top');

if (pageTop) {
    const updatePageTop = () => {
        const isVisible = window.scrollY > 300;
        pageTop.classList.toggle('UpMove', isVisible);
        pageTop.classList.toggle('DownMove', !isVisible);
    };

    window.addEventListener('scroll', updatePageTop, { passive: true });
    updatePageTop();
}

document.addEventListener("DOMContentLoaded", () => {
    const btn = document.querySelector(".toggle-btn");
    const mask = document.querySelector("#mask");
    const header = document.querySelector(".header");

    if (btn && mask) {
        const setMenuOpen = (isOpen, restoreFocus = false) => {
            btn.setAttribute("aria-expanded", String(isOpen));
            btn.classList.toggle("open", isOpen);
            mask.classList.toggle("open", isOpen);
            if (restoreFocus) btn.focus({ preventScroll: true });
        };

        btn.addEventListener("click", () => {
            setMenuOpen(btn.getAttribute("aria-expanded") === "false");
        });

        mask.addEventListener("click", (event) => {
            if (event.target.closest("a")) setMenuOpen(false, true);
        });

        document.addEventListener("keydown", (event) => {
            if (event.key === "Escape" && btn.getAttribute("aria-expanded") === "true") {
                setMenuOpen(false, true);
            }
        });

        document.addEventListener("focusin", (event) => {
            if (!btn.contains(event.target) && !mask.contains(event.target)) {
                setMenuOpen(false);
            }
        });

        const mobile = window.matchMedia("(max-width: 768px)");
        mobile.addEventListener("change", () => {
            if (!mobile.matches) setMenuOpen(false);
        });
    }

    if (header) {
        let triggerPoint = header.offsetHeight;

        const updateHeader = () => {
            if (window.scrollY > triggerPoint) {
                header.classList.add("is-scrolled");
            } else {
                header.classList.remove("is-scrolled");
            }
        };

        window.addEventListener("scroll", updateHeader);
        window.addEventListener("resize", () => {
            triggerPoint = header.offsetHeight;
            updateHeader();
        });
        updateHeader();
    }
});

const hero = document.querySelector('.hero');
const setupHeroSparkles = () => {
    const canvas = hero?.querySelector('.hero__sparkles');
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;

    const colors = ['#C9A227', '#E7C873', '#8A7061', '#D9B45B', '#B98A5E'];
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const mouse = window.matchMedia('(hover: hover) and (pointer: fine)');
    const random = (min, max) => min + Math.random() * (max - min);
    const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

    let particles = [];
    let width = 0;
    let height = 0;
    let dpr = 0;
    let frameId = null;
    let lastFrame = null;
    let nextDrawTime = null;
    let lastPointer = null;
    let visible = false;

    let lastTouch = null;
    let mobileImpulseX = 0;
    let mobileLift = 0;
    let gravityX = 0;
    let gravityY = 0.006;
    let sensorsActive = false;
    const canInteract = () => visible && !motion.matches && !document.hidden;

    const resetMobileInput = () => {
        lastTouch = null;
        mobileImpulseX = 0;
        mobileLift = 0;
    };

    const draw = () => {
        ctx.clearRect(0, 0, width, height);

        particles.forEach((p) => {
            ctx.globalAlpha = 0.55 + Math.sin(p.phase) * 0.45;
            ctx.beginPath();

            if (p.star) {
                ctx.strokeStyle = p.color;
                ctx.moveTo(p.x - p.radius, p.y);
                ctx.lineTo(p.x + p.radius, p.y);
                ctx.moveTo(p.x, p.y - p.radius);
                ctx.lineTo(p.x, p.y + p.radius);
                ctx.stroke();
            } else {
                ctx.fillStyle = p.color;
                ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
                ctx.fill();
            }
        });
        ctx.globalAlpha = 1;
    };

    const initialize = () => {
        const bounds = canvas.getBoundingClientRect();
        width = bounds.width;
        height = bounds.height;
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.lineWidth = 1.4;
        ctx.lineCap = 'round';
        lastPointer = null;
        resetMobileInput();

        particles = [];
        if (!width || !height) return;

        const particleCount = clamp(Math.round(width * height / 1050), 72, 480);
        particles = Array.from({ length: particleCount }, (_, i) => {
            const radius = random(1.4, 4);
            const star = i < particleCount * 0.2;
            const edge = radius + (star ? 0.7 : 0);
            const right = Math.max(edge, width - edge);
            const bottom = Math.max(edge, height - edge);

            const floating = Math.random() < 0.65;
            const homeX = random(width >= 680 && Math.random() < 0.55 ? width * 0.6 : edge, right);
            const homeY = random(edge, bottom);

            return {
                floating, homeX, homeY,
                x: homeX,
                y: homeY,
                vx: motion.matches || !mouse.matches ? 0 : random(-0.15, 0.15),
                vy: 0,
                radius,
                edge,
                right,
                bottom,
                star,
                color: colors[Math.floor(Math.random() * colors.length)],
                bounce: random(0.45, 0.6),
                phase: random(0, Math.PI * 2),
                twinkle: random(0.008, 0.025),
                sway: random(0, Math.PI * 2)
            };
        });
        draw();
    };

    const animate = (time) => {
        frameId = null;
        if (!visible || motion.matches || document.hidden) {
            lastFrame = null;
            nextDrawTime = null;
            return;
        }

        const frameInterval = 1000 / (mouse.matches ? 60 : 30);
        if (nextDrawTime !== null && time + 0.5 < nextDrawTime) {
            frameId = requestAnimationFrame(animate);
            return;
        }
        const scheduledTime = nextDrawTime ?? time;
        nextDrawTime = scheduledTime + frameInterval * Math.max(1, Math.floor((time - scheduledTime) / frameInterval) + 1);

        const step = lastFrame === null ? 1 : Math.min((time - lastFrame) / (1000 / 60), 2);
        lastFrame = time;
        const damping = Math.pow(0.985, step);

        const impulseX = mobileImpulseX;
        const lift = mobileLift;
        mobileImpulseX = 0;
        mobileLift = 0;

        particles.forEach((p) => {
            p.phase += p.twinkle * step;
            p.sway += 0.018 * step;

            if (impulseX || lift) {
                p.vx = clamp(p.vx + impulseX * random(0.5, 1.5) + lift * random(-0.35, 0.35), -5, 5);
                p.vy = clamp(p.vy - lift * random(0.5, 1.5), -6, 5);
            }
            const ax = p.floating ? (p.homeX - p.x) * 0.0005 : 0;
            const ay = p.floating ? (p.homeY - p.y) * 0.0005 + Math.cos(p.sway) * 0.005 - 0.006 : 0;
            p.vx = (p.vx + (Math.sin(p.sway) * 0.002 + gravityX + ax) * step) * damping;
            p.vy = (p.vy + (gravityY + ay) * step) * damping;
            p.x += p.vx * step;
            p.y += p.vy * step;

            if (p.x <= p.edge || p.x >= p.right) {
                p.x = clamp(p.x, p.edge, p.right);
                p.vx *= -p.bounce;
            }
            if (p.y <= p.edge || p.y >= p.bottom) {
                p.y = clamp(p.y, p.edge, p.bottom);
                p.vy *= -p.bounce;
            }
        });

        draw();
        frameId = requestAnimationFrame(animate);
    };

    const onOrientation = (event) => {
        if (!canInteract() || mouse.matches || !Number.isFinite(event.beta) || !Number.isFinite(event.gamma)) return;

        const radians = Math.PI / 180;
        const beta = event.beta * radians;
        const gamma = event.gamma * radians;
        const angle = (window.screen?.orientation?.angle ?? window.orientation ?? 0) * radians;
        const x = Math.sin(gamma) * Math.cos(beta);
        const y = Math.sin(beta);
        const screenX = x * Math.cos(angle) + y * Math.sin(angle);
        const screenY = -x * Math.sin(angle) + y * Math.cos(angle);

        gravityX = screenX * 0.035;
        gravityY = 0.002 + screenY * 0.008;
    };

    const onDeviceMotion = (event) => {
        if (!canInteract() || mouse.matches || !event.acceleration) return;

        const { x, y, z } = event.acceleration;
        const strength = Math.hypot(
            Number.isFinite(x) ? x : 0,
            Number.isFinite(y) ? y : 0,
            Number.isFinite(z) ? z : 0
        );
        if (strength > 4) {
            mobileLift = Math.max(mobileLift, Math.min((strength - 4) * 0.22, 2.2));
        }
    };

    // センサーの許可は要求しない。許可が必要な端末ではタッチ操作を使う。
    const updateSensors = (active) => {
        const shouldListen = active && !mouse.matches && window.isSecureContext === true;
        if (shouldListen === sensorsActive) return;
        sensorsActive = shouldListen;

        if (shouldListen) {
            if (window.DeviceOrientationEvent && typeof window.DeviceOrientationEvent.requestPermission !== 'function') {
                window.addEventListener('deviceorientation', onOrientation, { passive: true });
            }
            if (window.DeviceMotionEvent && typeof window.DeviceMotionEvent.requestPermission !== 'function') {
                window.addEventListener('devicemotion', onDeviceMotion, { passive: true });
            }
        } else {
            window.removeEventListener('deviceorientation', onOrientation);
            window.removeEventListener('devicemotion', onDeviceMotion);
            gravityX = 0;
            gravityY = 0.006;
        }
    };

    const updateLoop = () => {
        const active = canInteract();
        updateSensors(active);
        if (active) {
            if (frameId === null) frameId = requestAnimationFrame(animate);
        } else {
            if (frameId !== null) cancelAnimationFrame(frameId);
            frameId = null;
            lastFrame = null;
            nextDrawTime = null;
            lastPointer = null;
            resetMobileInput();
        }
    };

    hero.addEventListener('pointermove', (event) => {
        if (!visible || motion.matches || !mouse.matches || event.pointerType !== 'mouse') return;

        if (lastPointer) {
            const dx = clamp((event.clientX - lastPointer.x) / 6, -3, 3);
            const dy = clamp((event.clientY - lastPointer.y) / 6, -3, 3);
            const lift = Math.min(Math.hypot(dx, dy), 3);

            particles.forEach((p) => {
                p.vx += dx * 0.012 * random(0.6, 2.4);
                p.vy += (dy * 0.35 - lift) * 0.012 * random(0.6, 2.4);
            });
        }

        lastPointer = { x: event.clientX, y: event.clientY };
    }, { passive: true });

    hero.addEventListener('touchstart', (event) => {
        if (!canInteract() || event.touches.length !== 1) {
            lastTouch = null;
            return;
        }
        const touch = event.touches[0];
        lastTouch = { id: touch.identifier, x: touch.clientX, y: touch.clientY };
        mobileLift = Math.max(mobileLift, 1.8);
    }, { passive: true });

    hero.addEventListener('touchmove', (event) => {
        if (!canInteract() || !lastTouch || event.touches.length !== 1) {
            lastTouch = null;
            return;
        }
        const touch = event.touches[0];
        if (touch.identifier !== lastTouch.id) return;

        const dx = touch.clientX - lastTouch.x;
        const dy = touch.clientY - lastTouch.y;
        mobileImpulseX = clamp(mobileImpulseX + dx * 0.07, -2.5, 2.5);
        mobileLift = clamp(mobileLift + Math.hypot(dx, dy) * 0.09, 0, 2.8);
        lastTouch = { id: touch.identifier, x: touch.clientX, y: touch.clientY };
    }, { passive: true });

    const resetTouch = () => { lastTouch = null; };
    hero.addEventListener('touchend', resetTouch, { passive: true });
    hero.addEventListener('touchcancel', resetTouch, { passive: true });

    const resetPointer = () => { lastPointer = null; };
    hero.addEventListener('pointerleave', resetPointer);
    hero.addEventListener('pointercancel', resetPointer);
    mouse.addEventListener('change', () => {
        resetPointer();
        nextDrawTime = null;
        updateLoop();
    });

    const resize = () => {
        const bounds = canvas.getBoundingClientRect();
        if (bounds.width !== width || bounds.height !== height || Math.min(window.devicePixelRatio || 1, 2) !== dpr) {
            initialize();
        }
    };
    window.addEventListener('resize', resize, { passive: true });
    if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas);

    if ('IntersectionObserver' in window) {
        new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            updateLoop();
        }).observe(hero);
    } else {
        const checkVisibility = () => {
            const rect = hero.getBoundingClientRect();
            visible = rect.bottom > 0 && rect.top < window.innerHeight;
            updateLoop();
        };
        window.addEventListener('scroll', checkVisibility, { passive: true });
        window.addEventListener('resize', checkVisibility, { passive: true });
        checkVisibility();
    }

    document.addEventListener('visibilitychange', updateLoop);
    motion.addEventListener('change', () => {
        updateLoop();
        initialize();
    });
    initialize();
};

setupHeroSparkles();

const fadeUpTargets = document.querySelectorAll('.fade-up');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

if (fadeUpTargets.length && 'IntersectionObserver' in window && !reducedMotion.matches) {
    const revealFadeUp = (target, animate = true) => {
        const wasWaiting = target.classList.contains('is-fade-up-waiting');
        target.classList.remove('is-fade-up-waiting');
        fadeUpObserver.unobserve(target);

        if (!animate || reducedMotion.matches) {
            target.classList.remove('is-fade-up-running');
            return;
        }
        if (!wasWaiting) return;

        const cleanup = (event) => {
            if (event.target !== target || event.animationName !== 'fade-up-reveal') return;
            target.classList.remove('is-fade-up-running');
            target.removeEventListener('animationend', cleanup);
            target.removeEventListener('animationcancel', cleanup);
        };

        target.addEventListener('animationend', cleanup);
        target.addEventListener('animationcancel', cleanup);
        target.classList.add('is-fade-up-running');
    };

    const fadeUpObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) revealFadeUp(entry.target);
        });
    }, {
        rootMargin: '0px 0px -32px 0px',
        threshold: 0
    });

    fadeUpTargets.forEach((target) => {
        if (target.contains(document.activeElement)) return;
        target.classList.add('is-fade-up-waiting');
        target.addEventListener('focusin', () => revealFadeUp(target, false), { once: true });
        fadeUpObserver.observe(target);
    });

    reducedMotion.addEventListener('change', (event) => {
        if (!event.matches) return;
        fadeUpObserver.disconnect();
        fadeUpTargets.forEach((target) => {
            target.classList.remove('is-fade-up-waiting', 'is-fade-up-running');
        });
    });
}
