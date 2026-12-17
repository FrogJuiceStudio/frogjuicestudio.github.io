// ---- Pick which avatar design to use ----
// Available: "frog" | "carton" | "droplet" | "lotus"
const AVATAR_NAME = "frog";

// ---- HUD scale tuning ----
const HUD_SCALE_MULTIPLIER = 0.84;
const HUD_SCALE_MIN = 0.25;
const HUD_SCALE_MAX = 0.7;

class PlayerHUD extends HTMLElement {

    constructor() {
        super();

        this.attachShadow({ mode: "open" });

        this.handleResize = this.resizeHUD.bind(this);
        this.handleKeydown = this.onKeydown.bind(this);
        this.handleMessage = this.onMessage.bind(this);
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

            this.shadowRoot.innerHTML = `
                <style>${css}</style>
                ${html}
            `;

            this.initialize();

            this.initialized = true;

        } catch (error) {
            console.error("Player HUD loading failed:", error);
        } finally {
            this.loading = false;
        }
    }


    // CLEANUP

    disconnectedCallback() {

        window.removeEventListener("resize", this.handleResize);
        document.removeEventListener("keydown", this.handleKeydown);
        window.removeEventListener("message", this.handleMessage);

        if (this._avatarRaf) cancelAnimationFrame(this._avatarRaf);
    }


    // INITIALIZE HUD

    initialize() {

        // HUD SCALING

        this.hud = this.shadowRoot.getElementById("playerHUD");

        window.addEventListener("resize", this.handleResize);
        this.resizeHUD();


        // BUTTONS — dispatch a generic "open-panel" event.
        // Any panel module listening for it handles the rest.

        const buttonRow = this.shadowRoot.querySelector(".button-row");

        buttonRow.addEventListener("click", event => {

            const button = event.target.closest(".hud-button");

            if (!button || !buttonRow.contains(button)) return;

            this.openPanel(button.dataset.panel);
        });


        // USERNAME EDITOR

        this.usernameBox = this.shadowRoot.getElementById("usernameBox");
        this.usernameText = this.shadowRoot.getElementById("usernameText");
        this.usernameInput = this.shadowRoot.getElementById("usernameInput");

        this.saveButton = this.shadowRoot.getElementById("saveNameButton");
        this.cancelButton = this.shadowRoot.getElementById("cancelNameButton");

        this.editingUsername = false;

        const savedUsername = localStorage.getItem("playerUsername");

        if (savedUsername) {
            this.usernameText.textContent = savedUsername;
        }

        this.usernameBox.addEventListener("click", event => {
            if (!event.target.closest("button, input")) {
                this.openNameEditor();
            }
        });

        this.saveButton.addEventListener("click", () => {
            this.saveUsername();
        });

        this.cancelButton.addEventListener("click", () => {
            this.closeNameEditor();
        });

        this.usernameInput.addEventListener("keydown", event => {
            if (event.key === "Enter") {
                this.saveUsername();
            }
            if (event.key === "Escape") {
                this.closeNameEditor();
            }
        });


        // KEYBOARD SHORTCUT

        document.addEventListener("keydown", this.handleKeydown);


        // PARENT MESSAGE COMPATIBILITY

        window.addEventListener("message", this.handleMessage);


        // AVATAR

        this.initializeAvatar();


        // Expose the HUD element so panel modules can read/update the username
        // without importing player-hud.js. Loose coupling: they call
        // window.playerHUD?.getUsername?.() / setUsername?.(...).
        window.playerHUD = this;
    }


    // AVATAR

    initializeAvatar() {

        this.avatarEl = this.shadowRoot.querySelector(".avatar");

        if (!this.avatarEl) return;

        const src = window.JUICY_AVATARS?.[AVATAR_NAME];

        if (!src) {
            console.warn(
                `Avatar "${AVATAR_NAME}" not found in JUICY_AVATARS. ` +
                `Available:`, Object.keys(window.JUICY_AVATARS || {})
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
    }


    // HUD SCALING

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


    // POPUPS — dispatch a generic window event, panels handle themselves

    openPanel(name) {

        if (!name) return;

        window.dispatchEvent(new CustomEvent("open-panel", {
            detail: { name }
        }));
    }

    closeAllPanels() {

        window.dispatchEvent(new CustomEvent("close-panels"));
    }


    // PUBLIC API FOR PANEL MODULES

    getUsername() {
        return this.usernameText?.textContent ?? "";
    }

    setUsername(name) {
        if (!name) return;
        this.usernameText.textContent = name;
        localStorage.setItem("playerUsername", name);
    }


    // USERNAME EDITOR

    openNameEditor() {

        if (this.editingUsername) return;

        this.editingUsername = true;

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

        this.usernameText.style.display = "inline";
        this.usernameInput.style.display = "none";
        this.saveButton.style.display = "none";
        this.cancelButton.style.display = "none";
    }

    saveUsername() {

        const name = this.usernameInput.value.trim();

        if (!name) {
            this.usernameInput.focus();
            return;
        }

        this.usernameText.textContent = name;

        localStorage.setItem("playerUsername", name);

        this.closeNameEditor();
    }


    // KEYBOARD SHORTCUT

    onKeydown(event) {

        if (event.key === "Escape") {
            this.closeAllPanels();
        }
    }


    // PARENT MESSAGE COMPATIBILITY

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

// REGISTER COMPONENT

if (!customElements.get("player-hud")) {
    customElements.define("player-hud", PlayerHUD);
}