(function () {
    // ---- Create the particle canvas once ----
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

    // Custom cursor state
    const isTouch = window.matchMedia("(pointer: coarse)").matches;
    let mouseX = -100;
    let mouseY = -100;
    let cursorVisible = false;
    let cursorHover = false;

    // Hide the native cursor on desktop (leave touch devices alone)
    if (!isTouch) {
        const style = document.createElement("style");
        style.textContent = `
            html, body, * {
                cursor: none !important;
            }
        `;
        document.head.appendChild(style);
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

    // ---- Colors (Frog Juice pink only) ----
    const JUICE_COLORS = [
        "#ff86b3", // carton pink
        "#ff86b3",
        "#ff9ec4"  // lighter pink highlight
    ];

    // ---- Click Splash Particles ----
    function spawnJuice(x, y) {
        const count = 16 + Math.floor(Math.random() * 10);
        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 3 + Math.random() * 7;
            splashParticles.push({
                x,
                y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                r: 2 + Math.random() * 4,
                color: JUICE_COLORS[Math.floor(Math.random() * JUICE_COLORS.length)],
                life: 1,
                decay: 0.012 + Math.random() * 0.012,
                stretch: 0.6 + Math.random() * 0.8
            });
        }
        if (!rafId) rafId = requestAnimationFrame(tick);
    }

    // ---- Line Trail ----
    function addTrailPoint(x, y) {
        trailPoints.push({
            x,
            y,
            vx: 0,
            vy: 0,
            life: 1,
            decay: 0.04,
            color: trailPoints.length % 2 === 0 ? "#ff86b3" : "#ff9ec4",
            width: 9
        });

        if (trailPoints.length > 24) {
            trailPoints.shift();
        }

        if (!rafId) rafId = requestAnimationFrame(tick);
    }

    // ---- Draw Custom Cursor (Pink Juice Carton) ----
    function drawCursor(x, y) {
        if (isTouch || !cursorVisible) return;

        const scale = cursorHover ? 1.15 : 1;

        ctx.save();
        ctx.translate(x, y);
        ctx.scale(scale, scale);

        // Drop shadow / glow
        ctx.shadowColor = "rgba(0, 0, 0, 0.35)";
        ctx.shadowBlur = 8;
        ctx.shadowOffsetY = 3;

        // Carton body (pink)
        ctx.fillStyle = "#ff86b3";
        ctx.strokeStyle = "#141414";
        ctx.lineWidth = 2;
        ctx.lineJoin = "round";

        // Main box
        ctx.beginPath();
        ctx.moveTo(-8, -6);
        ctx.lineTo(7, -6);
        ctx.lineTo(9, 11);
        ctx.lineTo(-6, 11);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Top flap (slightly lighter)
        ctx.fillStyle = "#ff9ec4";
        ctx.beginPath();
        ctx.moveTo(-8, -6);
        ctx.lineTo(-11, -10);
        ctx.lineTo(4, -10);
        ctx.lineTo(7, -6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Straw
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(2, -10);
        ctx.lineTo(4, -16);
        ctx.lineTo(9, -18);
        ctx.stroke();

        ctx.strokeStyle = "#141414";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(2, -10);
        ctx.lineTo(4, -16);
        ctx.lineTo(9, -18);
        ctx.stroke();

        // Little frog face on the carton (green spot)
        ctx.fillStyle = "#00e67a";
        ctx.beginPath();
        ctx.arc(-0.5, 4, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#141414";
        ctx.lineWidth = 1;
        ctx.stroke();

        // Frog eyes
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(-2, 2.5, 1.1, 0, Math.PI * 2);
        ctx.arc(1, 2.5, 1.1, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#141414";
        ctx.beginPath();
        ctx.arc(-2, 2.5, 0.5, 0, Math.PI * 2);
        ctx.arc(1, 2.5, 0.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }

    function tick() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // ---- Draw splash particles ----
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

        // ---- Update and draw line trail ----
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

        // ---- Draw custom cursor on top ----
        drawCursor(mouseX, mouseY);

        if (splashParticles.length > 0 || trailPoints.length > 0 || cursorVisible) {
            rafId = requestAnimationFrame(tick);
        } else {
            rafId = null;
        }
    }

    // ---- Events ----
    document.addEventListener("pointermove", function (event) {
        mouseX = event.clientX;
        mouseY = event.clientY;
        cursorVisible = !isTouch;

        addTrailPoint(event.clientX, event.clientY);

        if (!rafId) rafId = requestAnimationFrame(tick);
    }, { passive: true });

    document.addEventListener("pointerdown", function (event) {
        if (event.button !== 0 && event.pointerType === "mouse") return;

        playSquishSound();
        spawnJuice(event.clientX, event.clientY);
    }, { passive: true });

    // Scale cursor slightly when hovering over interactive elements
    document.addEventListener("pointerover", function (event) {
        cursorHover = !!event.target.closest("button, a, input, select, textarea, [role='button'], .hud-button");
    }, { passive: true });

    // Hide cursor if pointer leaves the window
    document.addEventListener("pointerleave", function () {
        cursorVisible = false;
    });
    document.addEventListener("pointerenter", function () {
        cursorVisible = !isTouch;
    });
})();