
import { CONFIG } from "../../js/config.js";


class DebugPanel extends HTMLElement {

    constructor() {
        super();

        this.attachShadow({ mode: "open" });
    }


    async connectedCallback() {

        if (this.initialized || this.loading) return;

        this.loading = true;

        try {

            const htmlURL = new URL("./debug.html", import.meta.url);
            const cssURL = new URL("./debug.css", import.meta.url);

            const [html, css] = await Promise.all([

                fetch(htmlURL).then(response => {
                    if (!response.ok) {
                        throw new Error("Could not load debug.html");
                    }

                    return response.text();
                }),

                fetch(cssURL).then(response => {
                    if (!response.ok) {
                        throw new Error("Could not load debug.css");
                    }

                    return response.text();
                })

            ]);


            // LOAD SHADOW DOM

            this.shadowRoot.innerHTML = `
                <style>${css}</style>
                ${html}
            `;


            // CONFIGURATION

            if (!CONFIG.DebugEnabled) {
                this.style.display = "none";
                return;
            }


            this.initialize();

            this.initialized = true;

        }

        catch (error) {

            console.error("Debug component loading failed:", error);

        }

        finally {

            this.loading = false;

        }

    }


    // ==========================================
    // INITIALIZATION
    // ==========================================

    initialize() {

        this.debugPanel = this.shadowRoot.getElementById("debug-panel");

        this.EnableDebugPanel();

        this.SetButtonTextContent();

        this.SetButtonClickFeedback();

        this.SetupButtonActions();

    }


    // ==========================================
    // DEBUG PANEL
    // ==========================================

    EnableDebugPanel() {

        this.debugPanel.style.display = "flex";

    }


    SetButtonTextContent() {

        this.shadowRoot.querySelectorAll(".debug-btn").forEach(button => {

            button.textContent = button.dataset.action;

        });

    }


    SetButtonClickFeedback() {

        this.shadowRoot.querySelectorAll(".debug-btn").forEach(button => {

            button.addEventListener("click", () => {

                button.classList.add("clicked");

                setTimeout(() => {

                    button.classList.remove("clicked");

                }, 200);

            });

        });

    }


    // ==========================================
    // BUTTON ACTIONS
    // ==========================================

    SetupButtonActions() {

        this.shadowRoot.querySelectorAll(".debug-btn").forEach(button => {

            button.addEventListener("click", () => {

                const actions = {

                    TriggerAchievement: () => this.TriggerAchievement(),

                    TriggerAchievement2: () => this.TriggerAchievement2(),

                    ClearStorage: () => this.ClearStorage()

                };

                actions[button.dataset.action]?.();

            });

        });

    }


    // ==========================================
    // DEBUG FUNCTIONS
    // ==========================================


    TriggerAchievement() {
        const achievement = {
            id: Date.now(),
            name: "First Steps",
            description: "You unlocked your first achievement."
        };

        // Store event for other tabs
        localStorage.setItem(
            CONFIG.ACHIEVEMENT_EVENT_STORAGE_KEY,
            JSON.stringify(achievement)
        );

        // Notify this tab
        window.dispatchEvent(
            new CustomEvent("achievement-unlocked", {
                detail: achievement
            })
        );
    }

    TriggerAchievement2() {
        const achievement = {
            id: Date.now(),
            name: "Second Steps",
            description: "You unlocked another achievement."
        };

        // Store event for other tabs
        localStorage.setItem(
            CONFIG.ACHIEVEMENT_EVENT_STORAGE_KEY,
            JSON.stringify(achievement)
        );

        // Notify this tab
        window.dispatchEvent(
            new CustomEvent("achievement-unlocked", {
                detail: achievement
            })
        );
    }


    ClearStorage() {

        localStorage.removeItem(CONFIG.STORAGE_KEY);

    }


    // ==========================================
    // DEVELOPER CONSOLE
    // ==========================================

    // You can implement the console here later.
    // The original console markup is preserved in debug.html.

}


// ==========================================
// REGISTER COMPONENT
// ==========================================

customElements.define("debug-panel", DebugPanel);
