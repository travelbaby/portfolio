/////////////
//トップへ戻るボタンの表示切り替え
/////////////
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

/////////////
//ハンバーガー
/////////////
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

/////////////
// ★ FV：ガラスパネル内のスノードーム風キラキラ（カーソル追従の光は削除）
/////////////
const hero = document.querySelector('.hero');
const setupHeroSparkles = () => {
    const canvas = hero?.querySelector('.hero__sparkles');
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;

    const colors = ['#C9A227', '#E7C873', '#8A7061', '#D9B45B', '#B98A5E'];
    const particleCount = 480; // ★ 粒子の数を2倍に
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
    let nextDrawTime = null; // ★ 描画タイミングを制御する
    let lastPointer = null;
    let visible = false;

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
        // ★ サイズ変更時に一度だけ設定する
        ctx.lineWidth = 1.4;
        ctx.lineCap = 'round';
        lastPointer = null;

        particles = [];
        if (!width || !height) return;

        particles = Array.from({ length: particleCount }, (_, i) => {
            const radius = random(1.4, 4);
            const star = i < particleCount * 0.2;
            const edge = radius + (star ? 0.7 : 0);
            // ★ 粒子の移動範囲を初期化時に計算し、毎フレームの再計算を省く
            const right = Math.max(edge, width - edge);
            const bottom = Math.max(edge, height - edge);

            return {
                x: random(edge, right),
                // タッチ端末は下寄り、視差効果を減らす設定では静止した粒子を表示
                y: random(!mouse.matches && !motion.matches ? Math.max(edge, height * 0.6) : edge, bottom),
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

        // ★ 粒子数は維持し、マウス操作時は60fps・タッチ端末は30fpsを上限の目安にする
        // 高リフレッシュレート端末でも不要な描画を減らし、描画間隔のずれは蓄積させない
        const frameInterval = 1000 / (mouse.matches ? 60 : 30);
        if (nextDrawTime !== null && time + 0.5 < nextDrawTime) {
            frameId = requestAnimationFrame(animate);
            return;
        }
        const scheduledTime = nextDrawTime ?? time;
        nextDrawTime = scheduledTime + frameInterval * Math.max(1, Math.floor((time - scheduledTime) / frameInterval) + 1);

        // 60fpsを基準に、高リフレッシュレートでも同じ速さで動かす
        const step = lastFrame === null ? 1 : Math.min((time - lastFrame) / (1000 / 60), 2);
        lastFrame = time;
        const damping = Math.pow(0.985, step);

        particles.forEach((p) => {
            p.phase += p.twinkle * step;
            p.sway += 0.018 * step;
            p.vx = (p.vx + Math.sin(p.sway) * 0.002 * step) * damping;
            p.vy = (p.vy + 0.006 * step) * damping;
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

    const updateLoop = () => {
        if (visible && !motion.matches && !document.hidden) {
            if (frameId === null) frameId = requestAnimationFrame(animate);
        } else {
            if (frameId !== null) cancelAnimationFrame(frameId);
            frameId = null;
            lastFrame = null;
            nextDrawTime = null;
            lastPointer = null;
        }
    };

    // カーソルの移動量を力に変換。横・下に動かしても粒子が舞い上がる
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

    const resetPointer = () => { lastPointer = null; };
    hero.addEventListener('pointerleave', resetPointer);
    hero.addEventListener('pointercancel', resetPointer);
    mouse.addEventListener('change', () => {
        resetPointer();
        nextDrawTime = null;
    });

    const resize = () => {
        const bounds = canvas.getBoundingClientRect();
        if (bounds.width !== width || bounds.height !== height || Math.min(window.devicePixelRatio || 1, 2) !== dpr) {
            initialize();
        }
    };
    window.addEventListener('resize', resize, { passive: true });
    if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas);

    // 画面外・別タブでは描画ループを止め、再表示時に再開する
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

/////////////
// ★ 共通：.fade-up を付けた要素が画面内に入ったとき、一度だけ表示する
/////////////
const fadeUpTargets = document.querySelectorAll('.fade-up');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

// JSやIntersectionObserverが使えない環境では、通常どおり表示する
if (fadeUpTargets.length && 'IntersectionObserver' in window && !reducedMotion.matches) {
    const revealFadeUp = (target, animate = true) => {
        const wasWaiting = target.classList.contains('is-fade-up-waiting');
        target.classList.remove('is-fade-up-waiting');
        fadeUpObserver.unobserve(target);

        // キーボードでフォーカスした場合は、アニメーションを待たず表示する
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

    // 端末の「視差効果を減らす」等の設定が変更されたときも非表示のままにしない
    reducedMotion.addEventListener('change', (event) => {
        if (!event.matches) return;
        fadeUpObserver.disconnect();
        fadeUpTargets.forEach((target) => {
            target.classList.remove('is-fade-up-waiting', 'is-fade-up-running');
        });
    });
}
