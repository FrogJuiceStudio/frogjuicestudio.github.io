
class PopupPanel extends HTMLElement {
    static get observedAttributes() {
        return ["title", "meta", "src"];
    }

    constructor() {
        super();

        this.attachShadow({ mode: "open" });

        this.handleBackdropClick = this.onBackdropClick.bind(this);
        this.handleKeydown = this.onKeydown.bind(this);

        this._pendingOpen = false;
        this._contentRequest = 0;
        this.initialized = false;
        this.loading = false;
        this.keydownAttached = false;
    }

    async connectedCallback() {
        if (this.initialized) {
            this.attachKeyboardListener();
            return;
        }

        if (this.loading) return;

        this.loading = true;

        try {
            const [html, css] = await Promise.all([
                fetch(new URL("./popup-panel.html", import.meta.url))
                    .then(response => {
                        if (!response.ok) {
                            throw new Error("popup-panel.html missing");
                        }
                        return response.text();
                    }),

                fetch(new URL("./popup-panel.css", import.meta.url))
                    .then(response => {
                        if (!response.ok) {
                            throw new Error("popup-panel.css missing");
                        }
                        return response.text();
                    })
            ]);

            this.shadowRoot.innerHTML = `<style>${css}</style>${html}`;

            this.initialize();

            await this.loadContent();

            this.initialized = true;

            this.dispatchEvent(new CustomEvent("popup-panel-ready", {
                bubbles: true,
                composed: true
            }));

            if (this._pendingOpen) {
                this._pendingOpen = false;
                this.open();
            }

        } catch (error) {
            console.error("PopupPanel loading failed:", error);
        } finally {
            this.loading = false;
        }
    }

    disconnectedCallback() {
        this.detachKeyboardListener();
        this._contentRequest++;
    }

    attributeChangedCallback(name, oldValue, newValue) {
        if (oldValue === newValue) return;

        if (name === "title") {
            this.updateTitle(newValue);
        }

        if (name === "meta") {
            this.updateMeta(newValue);
        }

        if (name === "src" && this.initialized) {
            this.loadContent();
        }
    }

    initialize() {
        this.titleEl = this.shadowRoot.querySelector(
            ".popup-panel-title-text"
        );

        this.metaEl = this.shadowRoot.querySelector(
            ".popup-panel-meta"
        );

        this.contentEl = this.shadowRoot.querySelector(
            ".popup-panel-content"
        );

        this.backdropEl = this.shadowRoot.querySelector(
            ".popup-backdrop"
        );

        this.updateTitle(this.getAttribute("title") || "");
        this.updateMeta(this.getAttribute("meta") || "");

        this.backdropEl.addEventListener(
            "click",
            this.handleBackdropClick
        );

        this.attachKeyboardListener();
    }

    attachKeyboardListener() {
        if (this.keydownAttached) return;

        document.addEventListener("keydown", this.handleKeydown);
        this.keydownAttached = true;
    }

    detachKeyboardListener() {
        if (!this.keydownAttached) return;

        document.removeEventListener("keydown", this.handleKeydown);
        this.keydownAttached = false;
    }

    async loadContent() {
        const src = this.getAttribute("src");
        const requestId = ++this._contentRequest;

        if (!src || !this.contentEl) {
            if (this.contentEl) {
                this.contentEl.replaceChildren();
            }
            return;
        }

        try {
            const response = await fetch(
                new URL(src, document.baseURI)
            );

            if (!response.ok) {
                throw new Error(`Could not load ${src}`);
            }

            const html = await response.text();

            if (requestId !== this._contentRequest) return;

            this.contentEl.innerHTML = html;

        } catch (error) {
            if (requestId !== this._contentRequest) return;

            console.error(
                `Popup panel content "${src}" loading failed:`,
                error
            );

            this.contentEl.textContent =
                "Could not load panel content.";
        }
    }

    updateTitle(title) {
        if (this.titleEl) {
            this.titleEl.textContent = title || "";
        }
    }

    updateMeta(meta) {
        if (this.metaEl) {
            this.metaEl.textContent = meta || "";
        }
    }

    open() {
        if (!this.initialized) {
            this._pendingOpen = true;
            return;
        }

        document.querySelectorAll("popup-panel.open").forEach(panel => {
            if (panel !== this) {
                panel.close();
            }
        });

        this.classList.add("open");
        this.backdropEl?.classList.add("open");

        this.dispatchEvent(new CustomEvent("popup-panel-open", {
            bubbles: true,
            composed: true
        }));
    }

    close() {
        this._pendingOpen = false;

        this.classList.remove("open");
        this.backdropEl?.classList.remove("open");

        this.dispatchEvent(new CustomEvent("popup-panel-close", {
            bubbles: true,
            composed: true
        }));
    }

    isOpen() {
        return this.classList.contains("open");
    }

    setTitle(title) {
        this.updateTitle(title);
    }

    setMeta(meta) {
        this.updateMeta(meta);
    }

    setContent(html) {
        if (this.contentEl) {
            this.contentEl.innerHTML = html;
        }
    }

    getContentElement() {
        return this.contentEl;
    }

    onBackdropClick() {
        this.close();
    }

    onKeydown(event) {
        if (event.key === "Escape" && this.isOpen()) {
            this.close();
        }
    }
}

if (!customElements.get("popup-panel")) {
    customElements.define("popup-panel", PopupPanel);
}

// Registry

const registry = new Map();

export const popupPanel = {
    register(name, panel) {
        if (!name || !panel) return;

        registry.set(name, panel);
    },

    open(name) {
        const panel = registry.get(name);

        if (panel) {
            panel.open();
        } else {
            console.warn(
                `popupPanel.open: no panel registered for "${name}"`
            );
        }
    },

    closeAll() {
        registry.forEach(panel => panel.close());
    },

    get(name) {
        return registry.get(name);
    }
};

// Global events

window.addEventListener("open-panel", event => {
    const name = event.detail?.name;

    if (name) {
        popupPanel.open(name);
    }
});

window.addEventListener("close-panels", () => {
    popupPanel.closeAll();
});
