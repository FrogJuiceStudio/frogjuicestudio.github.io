
(function () {
    // ============================================================
    // CONFIG — COLORS & AMOUNTS
    // ============================================================
    const FROGJUICE_PINK = getComputedStyle(document.documentElement).getPropertyValue("--frogjuice-pink").trim();
    const FROGJUICE_GREEN = getComputedStyle(document.documentElement).getPropertyValue("--frogjuice-green").trim();

    const CURSOR_NAME = "pinkPointer";

    const TRAIL_COLORS  = ["#ff86b3", "#ff9ec4"];
    const SPLASH_COLORS = [FROGJUICE_GREEN];
    const HOVER_COLORS  = [FROGJUICE_PINK];

    const SPLASH_COUNT = 20;
    const HOVER_BURST  = 12;
    const HOVER_STREAM = 2;
    const HOVER_RATE   = 30;

    const TRAIL_DECAY = 0.04;

    // Rotational shake config
    const SHAKE_ANGLE = 0.32;
    const SHAKE_SPEED = 0;

    // Global cursor size multiplier
    const CURSOR_SCALE = 1.1;

    // Hover word particles
    const HOVER_WORD = "click";
    const HOVER_WORD_COUNT = 1;
    const HOVER_WORD_STREAM = 1;
    const HOVER_WORD_COLORS = [FROGJUICE_PINK];
    // const HOVER_WORD_COLORS = ["#ff86b3", "#ff9ec4"];
    const HOVER_WORD_SIZE_MIN = 10.5;
    const HOVER_WORD_SIZE_MAX = 12;
    const HOVER_WORD_COOLDOWN = 400;
    const HOVER_WORD_LIFE = 1.5;
    const HOVER_WORD_DECAY_MIN = 0.010;
    const HOVER_WORD_DECAY_MAX = 0.016;

    // Word spawn force
    const HOVER_WORD_SPEED_MIN = 0.25;
    const HOVER_WORD_SPEED_MAX = 0.85;
    const HOVER_WORD_DIST_MIN = 8;
    const HOVER_WORD_DIST_MAX = 18;

    // Hover label
    const HOVER_LABEL_ENABLED = false;
    const HOVER_LABEL_FONT_SIZE = 13;
    const HOVER_LABEL_FONT_FAMILY = "Arial, sans-serif";
    const HOVER_LABEL_COLOR = "#ff86b3";
    const HOVER_LABEL_OFFSET_Y = 26;
    const HOVER_LABEL_PADDING_X = 8;
    const HOVER_LABEL_PADDING_Y = 4;
    const HOVER_LABEL_BG = "rgba(0, 0, 0, 0.55)";
    const HOVER_LABEL_RADIUS = 5;

    // ============================================================
    // INITIALIZATION
    // ============================================================

    const canvas = document.createElement("canvas");
    canvas.id = "juice-click-canvas";

    Object.assign(canvas.style, {
        position: "fixed",
        inset: "0",
        width: "100%",
        height: "100%",
        pointerEvents: "none",
        zIndex: "1000001"
    });

    function initializeCanvas() {
        if (!document.body) {
            document.addEventListener("DOMContentLoaded", initializeCanvas, {
                once: true
            });
            return;
        }

        if (!canvas.isConnected) {
            document.body.appendChild(canvas);
        }

        startCursor();
    }

    // ============================================================
    // MAIN CURSOR
    // ============================================================

    function startCursor() {
        if (canvas.dataset.juicyInitialized) return;
        canvas.dataset.juicyInitialized = "1";

        const ctx = canvas.getContext("2d");

        if (!ctx) {
            console.error("Juicy cursor: Could not initialize canvas context.");
            return;
        }

        let splashParticles = [];
        let trailPoints = [];
        let rafId = null;

        const isTouch = window.matchMedia("(pointer: coarse)").matches;

        let mouseX = -100;
        let mouseY = -100;
        let cursorVisible = false;
        let cursorHover = false;
        let isOverUnity = false;

        // Rotational shake state
        let shakeTime = 0;
        let shakeAngle = 0;

        // Current hover label
        let currentHoverLabel = "";

        // ========================================================
        // HIDE NATIVE CURSOR EXCEPT UNITY
        // ========================================================

        if (!isTouch) {
            const hideCss = "cursor: none !important;";

            const style = document.createElement("style");

            style.textContent = `
                html, body, *, *::before, *::after {
                    ${hideCss}
                }
            `;

            function addHideStyle() {
                const target = document.head || document.documentElement;

                if (!target) {
                    document.addEventListener(
                        "DOMContentLoaded",
                        addHideStyle,
                        { once: true }
                    );
                    return;
                }

                if (!style.isConnected) {
                    target.appendChild(style);
                }
            }

            addHideStyle();

            function patchShadowRoots(root) {
                if (!root || !root.querySelectorAll) return;

                root.querySelectorAll("*").forEach(el => {
                    const shadow = el.shadowRoot;

                    if (!shadow) return;

                    if (!shadow.querySelector(
                        "style[data-juicy-cursor-hide]"
                    )) {
                        const s = document.createElement("style");

                        s.setAttribute("data-juicy-cursor-hide", "");

                        s.textContent = `
                            *, *::before, *::after {
                                ${hideCss}
                            }

                            .unity-container,
                            .unity-container *,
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

                        shadow.appendChild(s);
                    }

                    patchShadowRoots(shadow);
                });
            }

            patchShadowRoots(document);

            function startShadowObserver() {
                if (!document.documentElement) {
                    document.addEventListener(
                        "DOMContentLoaded",
                        startShadowObserver,
                        { once: true }
                    );
                    return;
                }

                const shadowObserver = new MutationObserver(() => {
                    patchShadowRoots(document);
                });

                shadowObserver.observe(document.documentElement, {
                    childList: true,
                    subtree: true
                });

                patchShadowRoots(document);
            }

            startShadowObserver();

            window.addEventListener("load", () => {
                patchShadowRoots(document);
            });

            setTimeout(() => {
                patchShadowRoots(document);
            }, 1000);
        }

        // ========================================================
        // UNITY DETECTION
        // ========================================================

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

            return (
                x >= r.left &&
                x <= r.right &&
                y >= r.top &&
                y <= r.bottom
            );
        }

        function isUnityFocused() {
            const { player, frame } = getUnityParts();

            if (!player) return false;

            const shadowActive = player.shadowRoot?.activeElement;

            if (shadowActive === frame) return true;
            if (document.activeElement === player) return true;

            return false;
        }

        // ========================================================
        // BOOT SCREEN DETECTION
        // ========================================================

        function getBootScreen() {
            return document.querySelector("boot-screen");
        }

        function isBootScreenActive() {
            const boot = getBootScreen();

            if (!boot) return false;

            return !boot.classList.contains("hide");
        }

        function hideForUnity() {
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

        // ========================================================
        // CANVAS RESIZE
        // ========================================================

        function resize() {
            const dpr = window.devicePixelRatio || 1;

            canvas.width = window.innerWidth * dpr;
            canvas.height = window.innerHeight * dpr;

            canvas.style.width = window.innerWidth + "px";
            canvas.style.height = window.innerHeight + "px";

            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }

        window.addEventListener("resize", resize);
        resize();

        // ========================================================
        // AUDIO
        // ========================================================

        let audioCtx = null;

        function ensureAudio() {
            if (!audioCtx) {
                const AudioContextClass =
                    window.AudioContext || window.webkitAudioContext;

                if (!AudioContextClass) return null;

                audioCtx = new AudioContextClass();
            }

            if (audioCtx.state === "suspended") {
                audioCtx.resume();
            }

            return audioCtx;
        }

        function playSquishSound() {
            try {
                const ctxA = ensureAudio();

                if (!ctxA) return;

                const now = ctxA.currentTime;

                const noise = ctxA.createBufferSource();
                const bufferSize = ctxA.sampleRate * 0.12;
                const buffer = ctxA.createBuffer(
                    1,
                    bufferSize,
                    ctxA.sampleRate
                );

                const data = buffer.getChannelData(0);

                for (let i = 0; i < bufferSize; i++) {
                    data[i] =
                        (Math.random() * 2 - 1) *
                        Math.exp(-i / (bufferSize * 0.25));
                }

                noise.buffer = buffer;

                const bandpass = ctxA.createBiquadFilter();

                bandpass.type = "bandpass";
                bandpass.frequency.setValueAtTime(600, now);
                bandpass.frequency.exponentialRampToValueAtTime(
                    1800,
                    now + 0.08
                );
                bandpass.Q.value = 1.2;

                const noiseGain = ctxA.createGain();

                noiseGain.gain.setValueAtTime(0.001, now);
                noiseGain.gain.exponentialRampToValueAtTime(
                    0.35,
                    now + 0.01
                );
                noiseGain.gain.exponentialRampToValueAtTime(
                    0.001,
                    now + 0.12
                );

                noise.connect(bandpass).connect(noiseGain).connect(
                    ctxA.destination
                );

                noise.start(now);

                const osc = ctxA.createOscillator();

                osc.type = "sine";
                osc.frequency.setValueAtTime(180, now);
                osc.frequency.exponentialRampToValueAtTime(
                    70,
                    now + 0.14
                );

                const oscGain = ctxA.createGain();

                oscGain.gain.setValueAtTime(0.25, now);
                oscGain.gain.exponentialRampToValueAtTime(
                    0.001,
                    now + 0.16
                );

                osc.connect(oscGain).connect(ctxA.destination);

                osc.start(now);
                osc.stop(now + 0.17);
            } catch (e) {}
        }

        // ========================================================
        // PARTICLE HELPERS
        // ========================================================

        function pickColor(arr) {
            return arr[Math.floor(Math.random() * arr.length)];
        }

        function spawnJuice(x, y) {
            for (let i = 0; i < SPLASH_COUNT; i++) {
                const angle = Math.random() * Math.PI * 2;
                const speed = 1.5 + Math.random() * 4;

                splashParticles.push({
                    kind: "dot",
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
                kind: "dot",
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

        function spawnHoverWord(x, y) {
            const angle = Math.random() * Math.PI * 2;

            const dist =
                HOVER_WORD_DIST_MIN +
                Math.random() * (
                    HOVER_WORD_DIST_MAX - HOVER_WORD_DIST_MIN
                );

            const speed =
                HOVER_WORD_SPEED_MIN +
                Math.random() * (
                    HOVER_WORD_SPEED_MAX - HOVER_WORD_SPEED_MIN
                );

            const size =
                HOVER_WORD_SIZE_MIN +
                Math.random() * (
                    HOVER_WORD_SIZE_MAX - HOVER_WORD_SIZE_MIN
                );

            splashParticles.push({
                kind: "word",
                text: HOVER_WORD,
                x: x + Math.cos(angle) * dist,
                y: y + Math.sin(angle) * dist,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed - 0.35,
                r: size,
                color: pickColor(HOVER_WORD_COLORS),
                life: HOVER_WORD_LIFE,
                decay:
                    HOVER_WORD_DECAY_MIN +
                    Math.random() * (
                        HOVER_WORD_DECAY_MAX - HOVER_WORD_DECAY_MIN
                    )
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
                color: TRAIL_COLORS[
                    trailPoints.length % TRAIL_COLORS.length
                ],
                width: 9
            });

            if (trailPoints.length > 24) {
                trailPoints.shift();
            }

            if (!rafId) rafId = requestAnimationFrame(tick);
        }

        // ========================================================
        // INTERACTIVE ELEMENT DETECTION
        // ========================================================

        const INTERACTIVE_SELECTOR =
            "button, a, input, select, textarea, [role='button'], " +
            ".hud-button, .username, .close-button, " +
            "[data-game-card], [data-game-id], " +
            ".game-tooltip-option:not(.disabled), [data-action]";

        function findInteractiveElement(event) {
            const path = event.composedPath
                ? event.composedPath()
                : [];

            for (const el of path) {
                if (!el || !el.matches) continue;

                if (
                    el === document.body ||
                    el === document.documentElement ||
                    el === window
                ) {
                    break;
                }

                if (el.matches(INTERACTIVE_SELECTOR)) {
                    return el;
                }
            }

            return null;
        }

        function isInteractiveTarget(event) {
            return !!findInteractiveElement(event);
        }

        function getInteractiveLabel(event) {
            const el = findInteractiveElement(event);

            if (!el) return "";

            if (el.getAttribute) {
                const custom = el.getAttribute("data-cursor-label");

                if (custom && custom.trim()) return custom.trim();
            }

            if (el.getAttribute) {
                const title = el.getAttribute("title");

                if (title && title.trim()) return title.trim();
            }

            if (el.getAttribute) {
                const aria = el.getAttribute("aria-label");

                if (aria && aria.trim()) return aria.trim();
            }

            if (el.textContent) {
                const text = el.textContent
                    .replace(/\s+/g, " ")
                    .trim();

                if (text) return text;
            }

            if (
                el.value &&
                typeof el.value === "string" &&
                el.value.trim()
            ) {
                return el.value.trim();
            }

            return "";
        }

        let lastHoverSprinkle = 0;
        let lastHoverWord = 0;

        // ========================================================
        // PARTICLE DRAWING
        // ========================================================

        function drawParticles() {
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

                if (p.kind === "word") {
                    ctx.save();

                    ctx.globalAlpha = Math.max(0, p.life);
                    ctx.fillStyle = p.color;
                    ctx.font = `700 ${p.r}px Arial, sans-serif`;
                    ctx.textAlign = "center";
                    ctx.textBaseline = "middle";

                    ctx.fillText(p.text, p.x, p.y);

                    ctx.restore();
                    continue;
                }

                const angle = Math.atan2(p.vy, p.vx);
                const speed = Math.hypot(p.vx, p.vy);

                const stretch =
                    1 + Math.min(speed * 0.12, 1.4) * (p.stretch || 1);

                ctx.save();

                ctx.translate(p.x, p.y);
                ctx.rotate(angle);

                ctx.globalAlpha = Math.max(0, p.life);
                ctx.fillStyle = p.color;

                ctx.beginPath();

                ctx.ellipse(
                    0,
                    0,
                    p.r * stretch,
                    p.r,
                    0,
                    0,
                    Math.PI * 2
                );

                ctx.fill();
                ctx.restore();
            }
        }

        // ========================================================
        // HOVER LABEL
        // ========================================================

        function drawHoverLabel() {
            if (!HOVER_LABEL_ENABLED) return;
            if (!cursorHover || !cursorVisible || !currentHoverLabel) return;

            ctx.save();

            ctx.font =
                `700 ${HOVER_LABEL_FONT_SIZE}px ${HOVER_LABEL_FONT_FAMILY}`;

            const text = currentHoverLabel;
            const textWidth = ctx.measureText(text).width;

            const boxW = textWidth + HOVER_LABEL_PADDING_X * 2;
            const boxH = HOVER_LABEL_FONT_SIZE + HOVER_LABEL_PADDING_Y * 2;

            const boxX = mouseX - boxW / 2;
            const boxY = mouseY + HOVER_LABEL_OFFSET_Y;

            ctx.globalAlpha = 0.9;
            ctx.fillStyle = HOVER_LABEL_BG;

            ctx.beginPath();

            if (ctx.roundRect) {
                ctx.roundRect(
                    boxX,
                    boxY,
                    boxW,
                    boxH,
                    HOVER_LABEL_RADIUS
                );
            } else {
                ctx.rect(boxX, boxY, boxW, boxH);
            }

            ctx.fill();

            ctx.globalAlpha = 1;
            ctx.fillStyle = HOVER_LABEL_COLOR;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";

            ctx.fillText(
                text,
                mouseX,
                boxY + boxH / 2
            );

            ctx.restore();
        }

        // ========================================================
        // ANIMATION LOOP
        // ========================================================

        function tick(now) {
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            // Hide custom cursor while Unity is focused or pointer is over it.
            if (isOverUnity || isUnityFocused()) {
                rafId = requestAnimationFrame(tick);
                return;
            }

            const bootActive = isBootScreenActive();

            // Rotational shake
            if (cursorHover && cursorVisible && !bootActive) {
                shakeTime += 16;
                shakeAngle =
                    Math.sin(shakeTime * SHAKE_SPEED) * SHAKE_ANGLE;
            } else {
                shakeAngle = 0;
            }

            // Hover stream
            if (
                !bootActive &&
                cursorHover &&
                cursorVisible &&
                now - lastHoverSprinkle > HOVER_RATE
            ) {
                lastHoverSprinkle = now;

                for (let i = 0; i < HOVER_STREAM; i++) {
                    spawnHoverSprinkle(mouseX, mouseY);
                }

                if (now - lastHoverWord > HOVER_WORD_COOLDOWN) {
                    lastHoverWord = now;

                    for (let i = 0; i < HOVER_WORD_STREAM; i++) {
                        spawnHoverWord(mouseX, mouseY);
                    }
                }
            }

            drawParticles();

            ctx.lineCap = "round";
            ctx.lineJoin = "round";

            // Remove expired trail points
            for (let i = trailPoints.length - 1; i >= 0; i--) {
                const pt = trailPoints[i];

                pt.life -= pt.decay;

                if (pt.life <= 0) {
                    trailPoints.splice(i, 1);
                }
            }

            // Draw trail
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

            // Draw cursor
            if (
                !isTouch &&
                cursorVisible &&
                window.JUICY_CURSORS?.[CURSOR_NAME]
            ) {
                const totalScale =
                    CURSOR_SCALE *
                    (cursorHover && !bootActive ? 1.15 : 1);

                ctx.save();

                ctx.translate(mouseX, mouseY);
                ctx.rotate(shakeAngle);
                ctx.scale(totalScale, totalScale);
                ctx.translate(-mouseX, -mouseY);

                window.JUICY_CURSORS[CURSOR_NAME](
                    ctx,
                    mouseX,
                    mouseY,
                    1
                );

                ctx.restore();
            }

            // Hover label
            if (!bootActive) {
                drawHoverLabel();
            }

            if (
                splashParticles.length > 0 ||
                trailPoints.length > 0 ||
                cursorVisible
            ) {
                rafId = requestAnimationFrame(tick);
            } else {
                rafId = null;
            }
        }

        // ========================================================
        // POINTER EVENTS
        // ========================================================

        document.addEventListener("pointermove", function (event) {
            const overUnity =
                isUnityOpen() &&
                isPointOverUnity(event.clientX, event.clientY);

            if (overUnity || isUnityFocused()) {
                hideForUnity();
                return;
            }

            unhideForUnity();

            mouseX = event.clientX;
            mouseY = event.clientY;

            cursorVisible = !isTouch;

            const bootActive = isBootScreenActive();

            const wasHover = cursorHover;

            cursorHover =
                !bootActive &&
                isInteractiveTarget(event);

            if (cursorHover) {
                currentHoverLabel = getInteractiveLabel(event);
            } else {
                currentHoverLabel = "";
            }

            if (cursorHover && !wasHover) {
                shakeTime = 0;

                for (let i = 0; i < HOVER_BURST; i++) {
                    spawnHoverSprinkle(mouseX, mouseY);
                }

                if (
                    performance.now() - lastHoverWord >
                    HOVER_WORD_COOLDOWN
                ) {
                    lastHoverWord = performance.now();

                    for (let i = 0; i < HOVER_WORD_COUNT; i++) {
                        spawnHoverWord(mouseX, mouseY);
                    }
                }
            }

            // No trail during boot screen
            if (!bootActive) {
                addTrailPoint(event.clientX, event.clientY);
            }

            if (!rafId) {
                rafId = requestAnimationFrame(tick);
            }
        }, { passive: true });

        document.addEventListener("pointerdown", function (event) {
            if (isOverUnity || isUnityFocused()) return;
            if (isBootScreenActive()) return;

            if (
                event.button !== 0 &&
                event.pointerType === "mouse"
            ) {
                return;
            }

            playSquishSound();
            spawnJuice(event.clientX, event.clientY);
        }, { passive: true });

        document.addEventListener("pointerleave", function () {
            cursorVisible = false;
            cursorHover = false;
            currentHoverLabel = "";
        });

        document.addEventListener("pointerenter", function () {
            cursorVisible = !isTouch;
        });

        // ========================================================
        // UNITY FOCUS HANDLING
        // ========================================================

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

        // Observe Unity being added later.
        function startUnityObserver() {
            if (!document.body) {
                document.addEventListener(
                    "DOMContentLoaded",
                    startUnityObserver,
                    { once: true }
                );
                return;
            }

            const unityObserver = new MutationObserver(bindUnityFocus);

            unityObserver.observe(document.body, {
                childList: true,
                subtree: true
            });
        }

        startUnityObserver();
    }

    // ============================================================
    // START
    // ============================================================

    initializeCanvas();

})();
