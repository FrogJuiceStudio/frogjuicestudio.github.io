(function () {
    // ============================================================
    //  CONFIG — COLORS & AMOUNTS
    // ============================================================

    const CURSOR_NAME = "carton";

    const TRAIL_COLORS  = ["#ff86b3", "#ff9ec4"];
    const SPLASH_COLORS = ["#ff86b3", "#ff86b3", "#ff9ec4"];
    const HOVER_COLORS  = ["#ff86b3", "#ff86b3", "#ff9ec4"];

    const SPLASH_COUNT = 30;
    const HOVER_BURST  = 12;
    const HOVER_STREAM = 2;
    const HOVER_RATE   = 30;

    const TRAIL_DECAY  = 0.04;

    // ============================================================
    //  NO NEED TO EDIT BELOW
    // ============================================================

    const canvas = document.createElement("canvas");
    canvas.id = "juice-click-canvas";
    Object.assign(canvas.style, {
        position: "fixed",
        inset: "0",
        width: "100%",
        height: "100%",
        pointerEvents: "none",
        zIndex: "999999"
    });
    document.body.appendChild(canvas);

    const ctx = canvas.getContext("2d");
    let splashParticles = [];
    let trailPoints = [];
    let rafId = null;

    const isTouch = window.matchMedia("(pointer: coarse)").matches;
    let mouseX = -100;
    let mouseY = -100;
    let cursorVisible = false;
    let cursorHover = false;
    let isOverUnity = false;

    // ---- Hide native cursor everywhere EXCEPT Unity player ----
    if (!isTouch) {
        const hideCss = `cursor: none !important;`;

        const style = document.createElement("style");
        style.textContent = `html, body, *, *::before, *::after { ${hideCss} }`;
        document.head.appendChild(style);

        function patchShadowRoots(root) {
            root.querySelectorAll("*").forEach(el => {
                if (el.shadowRoot) {
                    if (!el.shadowRoot.querySelector("style[data-juicy-cursor-hide]")) {
                        const s = document.createElement("style");
                        s.setAttribute("data-juicy-cursor-hide", "");
                        s.textContent = `
                            *, *::before, *::after { ${hideCss} }
                            .unity-container, .unity-container *,
                            .unity-overlay,
                            .unity-close,
                            #unityFocusPrompt {
                                cursor: auto !important;
                            }
                            .unity-close,
                            #unityFocusPrompt {
                                cursor: pointer !important;
                            }
                        `;
                        el.shadowRoot.appendChild(s);
                    }
                    patchShadowRoots(el.shadowRoot);
                }
            });
        }

        patchShadowRoots(document);
        const shadowObserver = new MutationObserver(() => patchShadowRoots(document));
        shadowObserver.observe(document.documentElement, {
            childList: true,
            subtree: true
        });
        window.addEventListener("load", () => patchShadowRoots(document));
        setTimeout(() => patchShadowRoots(document), 1000);
    }

    // ---- Unity detection ----
    function getUnityPlayer() {
        return document.querySelector("unity-player");
    }

    function getUnityParts() {
        const player = getUnityPlayer();
        if (!player || !player.shadowRoot) return {};
        return {
            player,
            container: player.shadowRoot.getElementById("unityContainer"),
            backdrop: player.shadowRoot.getElementById("unityBackdrop"),
            frame: player.shadowRoot.getElementById("unityFrame")
        };
    }

    function isUnityOpen() {
        const { container, backdrop } = getUnityParts();
        return !!(
            (container && !container.hidden) ||
            (backdrop && !backdrop.hidden)
        );
    }

    function isPointOverUnity(x, y) {
        const { container } = getUnityParts();
        if (!container || container.hidden) return false;

        const r = container.getBoundingClientRect();
        return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
    }

    function isUnityFocused() {
        const { player, frame } = getUnityParts();
        if (!player) return false;

        // Active element inside the shadow root (iframe itself)
        const shadowActive = player.shadowRoot?.activeElement;
        if (shadowActive === frame) return true;

        // Iframes can also steal focus from the main document:
        // when an iframe inside a shadow root is focused, document.activeElement
        // becomes the host (<unity-player>).
        if (document.activeElement === player) return true;

        return false;
    }

    function hideForUnity() {
        if (isOverUnity) return;
        isOverUnity = true;
        cursorVisible = false;
        cursorHover = false;
        trailPoints = [];
        splashParticles = [];
        ctx.clearRect(0, 0, canvas.width, canvas.height);
    }

    function unhideForUnity() {
        if (!isOverUnity) return;
        isOverUnity = false;
    }

    function resize() {
        canvas.width = window.innerWidth * devicePixelRatio;
        canvas.height = window.innerHeight * devicePixelRatio;
        canvas.style.width = window.innerWidth + "px";
        canvas.style.height = window.innerHeight + "px";
        ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    }
    window.addEventListener("resize", resize);
    resize();

    // ---- Audio ----
    let audioCtx = null;

    function ensureAudio() {
        if (!audioCtx) {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
        if (audioCtx.state === "suspended") {
            audioCtx.resume();
        }
        return audioCtx;
    }

    function playSquishSound() {
        try {
            const ctxA = ensureAudio();
            const now = ctxA.currentTime;

            const noise = ctxA.createBufferSource();
            const bufferSize = ctxA.sampleRate * 0.12;
            const buffer = ctxA.createBuffer(1, bufferSize, ctxA.sampleRate);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < bufferSize; i++) {
                data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.25));
            }
            noise.buffer = buffer;

            const bandpass = ctxA.createBiquadFilter();
            bandpass.type = "bandpass";
            bandpass.frequency.setValueAtTime(600, now);
            bandpass.frequency.exponentialRampToValueAtTime(1800, now + 0.08);
            bandpass.Q.value = 1.2;

            const noiseGain = ctxA.createGain();
            noiseGain.gain.setValueAtTime(0.001, now);
            noiseGain.gain.exponentialRampToValueAtTime(0.35, now + 0.01);
            noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

            noise.connect(bandpass).connect(noiseGain).connect(ctxA.destination);
            noise.start(now);

            const osc = ctxA.createOscillator();
            osc.type = "sine";
            osc.frequency.setValueAtTime(180, now);
            osc.frequency.exponentialRampToValueAtTime(70, now + 0.14);

            const oscGain = ctxA.createGain();
            oscGain.gain.setValueAtTime(0.25, now);
            oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

            osc.connect(oscGain).connect(ctxA.destination);
            osc.start(now);
            osc.stop(now + 0.17);
        } catch (e) {}
    }

    function pickColor(arr) {
        return arr[Math.floor(Math.random() * arr.length)];
    }

    function spawnJuice(x, y) {
        for (let i = 0; i < SPLASH_COUNT; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 3 + Math.random() * 8;
            splashParticles.push({
                x,
                y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                r: 2 + Math.random() * 4.5,
                color: pickColor(SPLASH_COLORS),
                life: 1,
                decay: 0.012 + Math.random() * 0.012,
                stretch: 0.6 + Math.random() * 0.8
            });
        }
        if (!rafId) rafId = requestAnimationFrame(tick);
    }

    function spawnHoverSprinkle(x, y) {
        const angle = Math.random() * Math.PI * 2;
        const dist = 10 + Math.random() * 16;
        const speed = 0.8 + Math.random() * 2.2;

        splashParticles.push({
            x: x + Math.cos(angle) * dist,
            y: y + Math.sin(angle) * dist,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 0.6,
            r: 1.2 + Math.random() * 2.2,
            color: pickColor(HOVER_COLORS),
            life: 0.85,
            decay: 0.02 + Math.random() * 0.015,
            stretch: 0.5 + Math.random() * 0.5
        });

        if (!rafId) rafId = requestAnimationFrame(tick);
    }

    function addTrailPoint(x, y) {
        trailPoints.push({
            x,
            y,
            vx: 0,
            vy: 0,
            life: 1,
            decay: TRAIL_DECAY,
            color: TRAIL_COLORS[trailPoints.length % TRAIL_COLORS.length],
            width: 9
        });

        if (trailPoints.length > 24) {
            trailPoints.shift();
        }

        if (!rafId) rafId = requestAnimationFrame(tick);
    }

    const INTERACTIVE_SELECTOR = "button, a, input, select, textarea, [role='button'], .hud-button, .username, .close-button";

    function isInteractiveTarget(event) {
        const path = event.composedPath ? event.composedPath() : [];
        for (const el of path) {
            if (!el || !el.matches) continue;
            if (el === document.body || el === document.documentElement || el === window) break;
            if (el.matches(INTERACTIVE_SELECTOR)) return true;
        }
        return false;
    }

    let lastHoverSprinkle = 0;

    function tick(now) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Hide custom cursor while Unity is focused OR pointer is over Unity
        if (isOverUnity || isUnityFocused()) {
            rafId = requestAnimationFrame(tick);
            return;
        }

        if (cursorHover && cursorVisible && now - lastHoverSprinkle > HOVER_RATE) {
            lastHoverSprinkle = now;
            for (let i = 0; i < HOVER_STREAM; i++) {
                spawnHoverSprinkle(mouseX, mouseY);
            }
        }

        for (let i = splashParticles.length - 1; i >= 0; i--) {
            const p = splashParticles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.vx *= 0.96;
            p.vy *= 0.96;
            p.life -= p.decay;

            if (p.life <= 0) {
                splashParticles.splice(i, 1);
                continue;
            }

            const angle = Math.atan2(p.vy, p.vx);
            const speed = Math.hypot(p.vx, p.vy);
            const stretch = 1 + Math.min(speed * 0.12, 1.4) * p.stretch;

            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(angle);
            ctx.globalAlpha = Math.max(0, p.life);
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.ellipse(0, 0, p.r * stretch, p.r, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        for (let i = trailPoints.length - 1; i >= 0; i--) {
            const pt = trailPoints[i];
            pt.life -= pt.decay;

            if (pt.life <= 0) {
                trailPoints.splice(i, 1);
            }
        }

        for (let i = 1; i < trailPoints.length; i++) {
            const prev = trailPoints[i - 1];
            const curr = trailPoints[i];

            ctx.beginPath();
            ctx.moveTo(prev.x, prev.y);
            ctx.lineTo(curr.x, curr.y);
            ctx.strokeStyle = curr.color;
            ctx.globalAlpha = Math.max(0, curr.life) * 0.85;
            ctx.lineWidth = curr.width * curr.life;
            ctx.stroke();
        }
        ctx.globalAlpha = 1;

        if (!isTouch && cursorVisible && window.JUICY_CURSORS?.[CURSOR_NAME]) {
            window.JUICY_CURSORS[CURSOR_NAME](ctx, mouseX, mouseY, cursorHover ? 1.15 : 1);
        }

        if (splashParticles.length > 0 || trailPoints.length > 0 || cursorVisible) {
            rafId = requestAnimationFrame(tick);
        } else {
            rafId = null;
        }
    }

    document.addEventListener("pointermove", function (event) {
        const overUnity = isUnityOpen() && isPointOverUnity(event.clientX, event.clientY);

        if (overUnity || isUnityFocused()) {
            hideForUnity();
            return;
        }

        unhideForUnity();

        mouseX = event.clientX;
        mouseY = event.clientY;
        cursorVisible = !isTouch;

        const wasHover = cursorHover;
        cursorHover = isInteractiveTarget(event);

        if (cursorHover && !wasHover) {
            for (let i = 0; i < HOVER_BURST; i++) spawnHoverSprinkle(mouseX, mouseY);
        }

        addTrailPoint(event.clientX, event.clientY);

        if (!rafId) rafId = requestAnimationFrame(tick);
    }, { passive: true });

    document.addEventListener("pointerdown", function (event) {
        if (isOverUnity || isUnityFocused()) return;
        if (event.button !== 0 && event.pointerType === "mouse") return;

        playSquishSound();
        spawnJuice(event.clientX, event.clientY);
    }, { passive: true });

    document.addEventListener("pointerleave", function () {
        cursorVisible = false;
        cursorHover = false;
    });

    document.addEventListener("pointerenter", function () {
        cursorVisible = !isTouch;
    });

    // Show/hide when Unity focus changes (listen for focus events inside the shadow root too)
    function bindUnityFocus() {
        const { player, frame } = getUnityParts();
        if (!player) return;

        if (!player.dataset.juicyFocusBound) {
            player.dataset.juicyFocusBound = "1";
            player.addEventListener("focusin", () => {
                isOverUnity = true;
                cursorVisible = false;
            });
            player.addEventListener("focusout", () => {
                if (!isUnityFocused()) {
                    isOverUnity = false;
                }
            });
        }

        if (frame && !frame.dataset.juicyFocusBound) {
            frame.dataset.juicyFocusBound = "1";
            frame.addEventListener("focus", () => {
                isOverUnity = true;
                cursorVisible = false;
            });
            frame.addEventListener("blur", () => {
                isOverUnity = false;
            });
        }
    }

    bindUnityFocus();
    const unityObserver = new MutationObserver(bindUnityFocus);
    unityObserver.observe(document.body, { childList: true, subtree: true });
})();