// ---- Pick which avatar design to use ----
// Available: "frog" | "carton" | "droplet" | "lotus"
const AVATAR_NAME = "frog";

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
                    if (!response.ok) {
                        throw new Error("Could not load player-hud.html");
                    }
                    return response.text();
                }),

                fetch(cssURL).then(response => {
                    if (!response.ok) {
                        throw new Error("Could not load player-hud.css");
                    }
                    return response.text();
                })
            ]);

            // Load isolated component
            this.shadowRoot.innerHTML = `
                <style>${css}</style>
                ${html}
            `;

            // Load saving panel content
            await this.loadSavePanel();

            // Initialize HUD
            this.initialize();

            // Initialize saving buttons
            this.initializeSavingPanel();

            this.initialized = true;

        } catch (error) {
            console.error("Player HUD loading failed:", error);

        } finally {
            this.loading = false;
        }
    }


    // LOAD SAVING PANEL

    async loadSavePanel() {

        const container = this.shadowRoot.querySelector(
            "#panel-saving .panel-content"
        );

        if (!container) return;

        const url = new URL("./save-panel.html", import.meta.url);

        try {
            const response = await fetch(url);

            if (!response.ok) {
                throw new Error("Could not load save-panel.html");
            }

            container.innerHTML = await response.text();

        } catch (error) {
            console.error("Saving panel loading failed:", error);
            container.textContent = "Could not load saving panel.";
        }
    }


    // SAVING PANEL BUTTONS

    initializeSavingPanel() {

        const downloadButton = this.shadowRoot.getElementById("downloadSaveButton");
        const uploadButton = this.shadowRoot.getElementById("uploadSaveButton");
        const fileInput = this.shadowRoot.getElementById("uploadSaveInput");
        const status = this.shadowRoot.getElementById("savingStatus");

        // Stop if the saving panel does not contain these elements
        if (!downloadButton || !uploadButton || !fileInput || !status) {
            return;
        }

        // DOWNLOAD JSON
        downloadButton.addEventListener("click", () => {

            const saveData = {
                username: this.usernameText.textContent,
                trophies: [],
                loot: []
            };

            const blob = new Blob(
                [JSON.stringify(saveData, null, 2)],
                { type: "application/json" }
            );

            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");

            link.href = url;
            link.download = "game-save.json";
            link.click();

            setTimeout(() => URL.revokeObjectURL(url), 1000);

            status.textContent = "Save downloaded!";
        });


        // OPEN FILE SELECTOR
        uploadButton.addEventListener("click", () => {
            fileInput.click();
        });


        // UPLOAD JSON
        fileInput.addEventListener("change", async () => {

            const file = fileInput.files[0];

            if (!file) return;

            try {

                const data = JSON.parse(await file.text());

                if (!data || typeof data !== "object" || Array.isArray(data)) {
                    throw new Error("Invalid save file");
                }

                if (typeof data.username === "string") {
                    this.usernameText.textContent = data.username;
                    localStorage.setItem("playerUsername", data.username);
                }

                // Restore trophies and loot here.

                status.textContent = "Save loaded successfully!";

            } catch (error) {

                status.textContent = "Invalid save file!";
                console.error(error);

            }

            fileInput.value = "";
        });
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


        // BUTTONS AND POPUPS

        const buttonRow = this.shadowRoot.querySelector(".button-row");

        // Event delegation also supports buttons added later
        buttonRow.addEventListener("click", event => {

            const button = event.target.closest(".hud-button");

            if (!button || !buttonRow.contains(button)) return;

            this.openPanel(button.dataset.panel);

        });


        this.shadowRoot.querySelectorAll(".close-button").forEach(button => {

            button.addEventListener("click", () => {
                button.closest(".panel").classList.remove("open");
            });

        });


        // USERNAME EDITOR

        this.usernameBox = this.shadowRoot.getElementById("usernameBox");
        this.usernameText = this.shadowRoot.getElementById("usernameText");
        this.usernameInput = this.shadowRoot.getElementById("usernameInput");

        this.editButton = this.shadowRoot.getElementById("editNameButton"); // may be null (pencil removed)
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

        if (this.editButton) {
            this.editButton.addEventListener("click", () => {
                this.openNameEditor();
            });
        }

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


        // OPTIONAL PARENT MESSAGE COMPATIBILITY

        window.addEventListener("message", this.handleMessage);


        // INITIALIZE AVATAR

        this.initializeAvatar();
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

        const scale = Math.min(
            window.innerWidth / 1920,
            window.innerHeight / 1080
        ) * 5;

        this.hud.style.setProperty(
            "--hud-scale",
            Math.max(0.25, Math.min(scale, 0.7))
        );
    }


    // POPUPS

    openPanel(name) {

        if (!name) return;

        const panel = this.shadowRoot.getElementById("panel-" + name);

        if (panel) {
            panel.classList.add("open");
        }
    }


    closeAllPanels() {

        this.shadowRoot.querySelectorAll(".panel.open").forEach(panel => {
            panel.classList.remove("open");
        });
    }


    // USERNAME EDITOR

    openNameEditor() {

        if (this.editingUsername) return;

        this.editingUsername = true;

        this.usernameInput.value = this.usernameText.textContent;

        this.usernameText.style.display = "none";
        if (this.editButton) this.editButton.style.display = "none";

        this.usernameInput.style.display = "block";
        this.saveButton.style.display = "inline-block";
        this.cancelButton.style.display = "inline-block";

        this.usernameInput.focus();
        this.usernameInput.select();
    }


    closeNameEditor() {

        this.editingUsername = false;

        this.usernameText.style.display = "inline";
        if (this.editButton) this.editButton.style.display = "inline-block";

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