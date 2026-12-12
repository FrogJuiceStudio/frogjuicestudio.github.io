const CSS_URL = new URL("./unity-player.css", import.meta.url).href;

class UnityPlayer extends HTMLElement {
    #active = false;

    connectedCallback() {
        if (!this.shadowRoot) this.#build();
        window.addEventListener("unityGameEvent", this.#onGameEvent);
    }

    disconnectedCallback() {
        window.removeEventListener("unityGameEvent", this.#onGameEvent);
    }

    // ---- PUBLIC API ----
    start(gameId) {
        this.#active = true;
        this.#blur();

        this.backdrop.hidden = false;
        this.container.hidden = false;

        // Assigned via JS, so this resolves relative to index.html (not this file)
        this.frame.src = `./myGames/${gameId}/Build/index.html`;
    }

    close() {
        this.#active = false;

        this.container.hidden = true;
        this.backdrop.hidden = true;
        this.closeButton.hidden = true;
        this.focusPrompt.hidden = true;
        this.#blur();

        this.frame.src = "about:blank";
    }

    // ---- SETUP ----
    #build() {
        this.attachShadow({ mode: "open" }).innerHTML = `
            <link rel="stylesheet" href="${CSS_URL}">

            <div id="unityBackdrop" class="unity-backdrop" hidden></div>
            <div id="unityContainer" class="unity-container" hidden>
                <em id="unityFocusPrompt" hidden>click to focus</em>
                <button id="closeUnity" class="unity-close" type="button" hidden>✕</button>
                <iframe id="unityFrame" class="unity-overlay blurred"></iframe>
            </div>
        `;

        const $ = id => this.shadowRoot.getElementById(id);
        this.backdrop = $("unityBackdrop");
        this.container = $("unityContainer");
        this.focusPrompt = $("unityFocusPrompt");
        this.closeButton = $("closeUnity");
        this.frame = $("unityFrame");

        this.closeButton.addEventListener("click", () => this.close());
        this.focusPrompt.addEventListener("click", () => this.#focusGame());
        this.frame.addEventListener("load", () => this.#onFrameLoad());
    }

    // ---- EVENTS ----
    #onGameEvent = (e) => {
        console.log("EVENT RECEIVED:", e.detail?.event);
    };

    #onFrameLoad() {
        // Also fires for about:blank (initial load and after close)
        if (!this.#active) return;

        console.log("%c unityFrame load", "color: red;");
        this.closeButton.hidden = false;

        const win = this.frame.contentWindow;
        win.addEventListener("focus", this.#onFocusEnter);
        win.addEventListener("blur", this.#onFocusExit);
        this.frame.focus();
    }

    #onFocusEnter = () => {
        console.log("%c >> FOCUS ENTER", "color: steelblue;");
        this.#sharpen();
        this.focusPrompt.hidden = true;
    };

    #onFocusExit = () => {
        console.log("%c >> FOCUS EXIT", "color: lightpink;");
        this.#blur();
        this.focusPrompt.hidden = false;
    };

    // ---- HELPERS ----
    #focusGame() {
        this.frame.focus();
        this.frame.contentWindow?.focus();
    }

    #blur() {
        this.frame?.classList.add("blurred");
    }

    #sharpen() {
        this.frame?.classList.remove("blurred");
    }
}

customElements.define("unity-player", UnityPlayer);
