const AVATAR_NAME = "frog";
const HUD_SCALE_MULTIPLIER = 0.84;
const HUD_SCALE_MIN = 0.25;
const HUD_SCALE_MAX = 0.7;

const MAX_USERNAME_LENGTH = 20;

class PlayerHUD extends HTMLElement {
    constructor() {
        super();

        this.attachShadow({ mode: "open" });

        this.handleResize = this.resizeHUD.bind(this);
        this.handleKeydown = this.onKeydown.bind(this);
        this.handleMessage = this.onMessage.bind(this);

        this.avatarClickTimes = [];
        this.avatarClickThreshold = 10;
        this.avatarClickWindow = 3000;

        // Avatar particle cooldown
        this.avatarParticleCooldown = 1000;
        this.lastAvatarParticleTime = -Infinity;

        this.usernameMeasureCanvas = document.createElement("canvas");
    }

    async connectedCallback() {
        if (this.initialized || this.loading) return;

        this.loading = true;

        try {
            const htmlURL = new URL("./player-hud.html", import.meta.url);
            const cssURL = new URL("./player-hud.css", import.meta.url);

            const [html, css] = await Promise.all([
                fetch(htmlURL).then(response => {
                    if (!response.ok) throw new Error("Could not load player-hud.html");
                    return response.text();
                }),
                fetch(cssURL).then(response => {
                    if (!response.ok) throw new Error("Could not load player-hud.css");
                    return response.text();
                })
            ]);

            this.shadowRoot.innerHTML = `<style>${css}</style>${html}`;

            this.initialize();
            this.initialized = true;

        } catch (error) {
            console.error("Player HUD loading failed:", error);

        } finally {
            this.loading = false;
        }
    }

    disconnectedCallback() {
        window.removeEventListener("resize", this.handleResize);
        document.removeEventListener("keydown", this.handleKeydown);
        window.removeEventListener("message", this.handleMessage);

        if (this._avatarRaf) cancelAnimationFrame(this._avatarRaf);

        clearTimeout(this.squishTimeout);

        if (window.playerHUD === this) window.playerHUD = null;
    }

    initialize() {
        this.hud = this.shadowRoot.getElementById("playerHUD");

        window.addEventListener("resize", this.handleResize);
        this.resizeHUD();

        const buttonRow = this.shadowRoot.querySelector(".button-row");

        buttonRow.addEventListener("click", event => {
            const button = event.target.closest(".hud-button");

            if (!button || !buttonRow.contains(button)) return;

            this.openPanel(button.dataset.panel);
        });

        this.usernameBox = this.shadowRoot.getElementById("usernameBox");
        this.usernameText = this.shadowRoot.getElementById("usernameText");
        this.usernameInput = this.shadowRoot.getElementById("usernameInput");
        this.saveButton = this.shadowRoot.getElementById("saveNameButton");
        this.cancelButton = this.shadowRoot.getElementById("cancelNameButton");

        this.editingUsername = false;

        const savedUsername = localStorage.getItem("playerUsername");

        if (savedUsername) {
            this.usernameText.textContent = this.limitUsername(savedUsername);
        }

        this.usernameBox.addEventListener("click", event => {
            if (!event.target.closest("button, input")) {
                this.openNameEditor();
            }
        });

        this.saveButton.addEventListener("click", () => this.saveUsername());
        this.cancelButton.addEventListener("click", () => this.closeNameEditor());

        this.usernameInput.addEventListener("input", () => {
            this.usernameInput.value = this.limitUsername(
                this.usernameInput.value
            );
        });

        this.usernameInput.addEventListener("keydown", event => {
            if (event.key === "Enter") this.saveUsername();
            if (event.key === "Escape") this.closeNameEditor();
        });

        document.addEventListener("keydown", this.handleKeydown);
        window.addEventListener("message", this.handleMessage);

        this.initializeAvatar();

        window.playerHUD = this;
    }

    // ========================================
    // REGION: USERNAME WIDTH LIMIT
    // ========================================

    getUsernameMaxWidth() {
        if (!this.usernameBox || !this.hud) return 190;

        const boxStyle = getComputedStyle(this.usernameBox);

        // The idle username box is 80% of the 260px HUD width.
        const idleBoxWidth = this.hud.clientWidth * 0.8;

        const horizontalPadding =
            parseFloat(boxStyle.paddingLeft) +
            parseFloat(boxStyle.paddingRight);

        const horizontalBorders =
            parseFloat(boxStyle.borderLeftWidth) +
            parseFloat(boxStyle.borderRightWidth);

        return Math.max(
            0,
            idleBoxWidth - horizontalPadding - horizontalBorders
        );
    }

    limitUsername(value) {
        const canvas = this.usernameMeasureCanvas;
        const context = canvas.getContext("2d");

        if (!context) {
            return String(value).slice(0, MAX_USERNAME_LENGTH);
        }

        const style = getComputedStyle(this.usernameText);

        context.font = style.font;

        const maxWidth = this.getUsernameMaxWidth();

        let result = Array.from(String(value))
            .slice(0, MAX_USERNAME_LENGTH)
            .join("");

        while (
            result.length > 0 &&
            context.measureText(result).width > maxWidth
        ) {
            result = Array.from(result).slice(0, -1).join("");
        }

        return result;
    }

    // ========================================
    // REGION: AVATAR
    // ========================================

    initializeAvatar() {
        this.avatarEl = this.shadowRoot.querySelector(".avatar");

        if (!this.avatarEl) return;

        const src = window.JUICY_AVATARS?.[AVATAR_NAME];

        if (!src) {
            console.warn(
                `Avatar "${AVATAR_NAME}" not found in JUICY_AVATARS. Available:`,
                Object.keys(window.JUICY_AVATARS || {})
            );

            return;
        }

        const img = document.createElement("img");

        img.src = src;
        img.alt = AVATAR_NAME;
        img.style.width = "100%";
        img.style.height = "100%";
        img.style.objectFit = "cover";
        img.style.display = "block";

        this.avatarEl.innerHTML = "";
        this.avatarEl.appendChild(img);

        this.avatarEl.addEventListener("click", () => this.handleAvatarClick());
    }

    handleAvatarClick() {
        if (!this.avatarEl) return;

        this.avatarEl.classList.remove("is-squishing");

        void this.avatarEl.offsetWidth;

        this.avatarEl.classList.add("is-squishing");

        clearTimeout(this.squishTimeout);

        this.squishTimeout = setTimeout(() => {
            this.avatarEl?.classList.remove("is-squishing");
        }, 400);

        const now = performance.now();

        this.avatarClickTimes.push(now);

        this.avatarClickTimes = this.avatarClickTimes.filter(
            time => now - time <= this.avatarClickWindow
        );

        if (this.avatarClickTimes.length >= this.avatarClickThreshold) {
            this.avatarClickTimes = [];

            if (now - this.lastAvatarParticleTime >= this.avatarParticleCooldown) {
                this.lastAvatarParticleTime = now;
                this.spawnAvatarParticles();
            }
        }
    }

    // ========================================
    // REGION: FULL-SCREEN AVATAR PARTICLES
    // ========================================

    spawnAvatarParticles() {
        const colors = [
            "#ff4d6d",
            "#ffbe0b",
            "#fb5607",
            "#8338ec",
            "#3a86ff",
            "#06d6a0",
            "#ff70a6",
            "#ffffff",
            "#8ae257"
        ];

        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");

        if (!ctx) return;

        // Play confetti launch sound
        const confettiSound = new Audio("./sounds/confetti.wav");
        confettiSound.volume = 0.6;
        confettiSound.play().catch(error => {
            console.warn("Could not play confetti sound:", error);
        });

        const width = window.innerWidth;
        const height = window.innerHeight;
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

        canvas.width = width * dpr;
        canvas.height = height * dpr;

        Object.assign(canvas.style, {
            position: "fixed",
            inset: "0",
            width: "100%",
            height: "100%",
            pointerEvents: "none",
            zIndex: "2147483647"
        });

        document.body.appendChild(canvas);
        ctx.scale(dpr, dpr);

        const particleCount = 300;
        const particles = [];

        for (let i = 0; i < particleCount; i++) {
            const angle = (Math.random() * 75 + 15) * (Math.PI / 180) + 0.6;
            const speed = 1100 + Math.random() * 500;

            particles.push({
                x: width + Math.random() * 80,
                y: height + Math.random() * 100,
                vx: -Math.cos(angle) * speed,
                vy: -Math.sin(angle) * speed,
                gravity: 300 + Math.random() * 250,
                width: 4 + Math.random() * 7,
                height: 3 + Math.random() * 5,
                rotation: Math.random() * Math.PI * 2,
                rotationSpeed: (Math.random() - 0.5) * 12,
                wobble: Math.random() * 35,
                wobbleSpeed: 2 + Math.random() * 4,
                color: colors[Math.floor(Math.random() * colors.length)],
                life: 0,
                duration: 5 + Math.random() * 3
            });
        }

        let previousTime = 0;
        let animationFrame;

        function animate(timestamp) {
            if (!previousTime) previousTime = timestamp;

            const delta = Math.min((timestamp - previousTime) / 1000, 0.033);
            previousTime = timestamp;

            ctx.clearRect(0, 0, width, height);

            let alive = false;

            for (const p of particles) {
                if (p.life >= p.duration) continue;

                alive = true;
                p.life += delta;

                // Gradually reduce speed through air resistance.
                const drag = Math.pow(0.35, delta);

                p.vx *= drag;
                p.vy *= drag;

                p.x += p.vx * delta;
                p.y += p.vy * delta;
                p.vy += p.gravity * delta;

                p.rotation += p.rotationSpeed * delta;

                const progress = p.life / p.duration;
                const opacity = Math.min(progress * 12, 1) *
                    Math.max(0, 1 - Math.pow(progress, 5));

                const wobble = Math.sin(p.life * p.wobbleSpeed) * p.wobble;

                ctx.save();
                ctx.translate(p.x + wobble, p.y);
                ctx.rotate(p.rotation);
                ctx.globalAlpha = opacity;
                ctx.fillStyle = p.color;

                ctx.fillRect(
                    -p.width / 2,
                    -p.height / 2,
                    p.width,
                    p.height
                );

                ctx.restore();
            }

            if (alive) {
                animationFrame = requestAnimationFrame(animate);
            } else {
                canvas.remove();
            }
        }

        animationFrame = requestAnimationFrame(animate);
    }

    // ========================================
    // REGION: HUD SCALING
    // ========================================

    resizeHUD() {
        if (!this.hud) return;

        const responsive = Math.min(
            window.innerWidth / 1920,
            window.innerHeight / 1080
        ) * 5;

        const clamped = Math.max(
            HUD_SCALE_MIN,
            Math.min(responsive, HUD_SCALE_MAX)
        );

        const finalScale = clamped * HUD_SCALE_MULTIPLIER;

        this.hud.style.setProperty("--hud-scale", finalScale);
    }

    // ========================================
    // REGION: PANELS
    // ========================================

    openPanel(name) {
        if (!name) return;

        window.dispatchEvent(
            new CustomEvent("open-panel", {
                detail: { name }
            })
        );
    }

    closeAllPanels() {
        window.dispatchEvent(new CustomEvent("close-panels"));
    }

    // ========================================
    // REGION: USERNAME
    // ========================================

    getUsername() {
        return this.usernameText?.textContent ?? "";
    }

    setUsername(name) {
        if (!name) return;

        const limitedName = this.limitUsername(name);

        this.usernameText.textContent = limitedName;

        localStorage.setItem("playerUsername", limitedName);
    }

    openNameEditor() {
        if (this.editingUsername) return;

        this.editingUsername = true;

        this.usernameBox.classList.add("is-editing");

        this.usernameInput.value = this.usernameText.textContent;

        this.usernameText.style.display = "none";
        this.usernameInput.style.display = "block";
        this.saveButton.style.display = "inline-block";
        this.cancelButton.style.display = "inline-block";

        this.usernameInput.focus();
        this.usernameInput.select();
    }

    closeNameEditor() {
        this.editingUsername = false;

        this.usernameBox.classList.remove("is-editing");

        this.usernameText.style.display = "inline";
        this.usernameInput.style.display = "none";
        this.saveButton.style.display = "none";
        this.cancelButton.style.display = "none";
    }

    saveUsername() {
        const name = this.limitUsername(this.usernameInput.value.trim());

        if (!name) {
            this.usernameInput.focus();
            return;
        }

        this.usernameText.textContent = name;

        localStorage.setItem("playerUsername", name);

        this.closeNameEditor();
    }

    // ========================================
    // REGION: KEYBOARD & MESSAGES
    // ========================================

    onKeydown(event) {
        if (event.key === "Escape") {
            this.closeAllPanels();
        }
    }

    onMessage(event) {
        if (event.source !== window.parent) return;
        if (event.data?.type !== "PLAYER_ACTION") return;

        switch (event.data.action) {
            case "trophies":
            case "saving":
            case "loot":
                this.openPanel(event.data.action);
                break;

            case "close-panels":
                this.closeAllPanels();
                break;

            case "edit-username":
                this.openNameEditor();
                break;
        }
    }
}

if (!customElements.get("player-hud")) {
    customElements.define("player-hud", PlayerHUD);
}