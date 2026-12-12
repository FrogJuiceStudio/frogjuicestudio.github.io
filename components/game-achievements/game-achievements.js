import { CONFIG } from "../../js/config.js";

const ICONS_URL = "https://cdn.jsdelivr.net/npm/bootstrap-icons@1.13.1/font/bootstrap-icons.min.css";
const CSS_URL = new URL("./game-achievements.css", import.meta.url).href;

// @font-face rules don't work inside a shadow root, so the icon font
// has to be loaded once in the main document as well.
if (!document.querySelector(`link[href="${ICONS_URL}"]`)) {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = ICONS_URL;
    document.head.appendChild(link);
}

function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text ?? "";
    return div.innerHTML;
}

class AchievementsPanel extends HTMLElement {
    connectedCallback() {
        if (this.shadowRoot) return;

        this.attachShadow({ mode: "open" }).innerHTML = `
            <link rel="stylesheet" href="${ICONS_URL}">
            <link rel="stylesheet" href="${CSS_URL}">

            <div id="achievementsBackdrop" hidden>
                <div class="achievements-panel">
                    <div class="achievements-header">
                        <h2>
                            <i class="bi bi-trophy-fill"></i>
                            Achievements
                            <span id="achievementProgress">0/0</span>
                        </h2>
                        <button class="achievements-close" id="closeButton">✕</button>
                    </div>
                    <div id="achievementsList"></div>
                </div>
            </div>
        `;

        this.backdrop = this.shadowRoot.getElementById("achievementsBackdrop");
        this.list = this.shadowRoot.getElementById("achievementsList");
        this.progress = this.shadowRoot.getElementById("achievementProgress");

        this.shadowRoot.getElementById("closeButton").addEventListener("click", () => this.hide());
    }

    show(gameId) {
        this.list.innerHTML = "";

        const storage = JSON.parse(localStorage.getItem(CONFIG.SAVEDATA_KEY));
        const game = storage?.games?.find(g => g.gameId === gameId);

        if (!game) {
            this.progress.textContent = "0/1";
            this.#addAchievement("No Title", "No Description");
        } else {
            this.#updateProgress(game.achievements);
            game.achievements.forEach(ach =>
                this.#addAchievement(ach.title, ach.description, ach.unlocked)
            );
        }

        this.backdrop.hidden = false;
    }

    hide() {
        this.backdrop.hidden = true;
    }

    #addAchievement(title, description, unlocked = false) {
        this.list.insertAdjacentHTML("beforeend", `
            <div class="achievement-item ${unlocked ? "unlocked" : ""}">
                <i class="bi bi-trophy achievement-icon"></i>
                <div class="achievement-info">
                    <h5>${escapeHtml(title)}</h5>
                    <small>${escapeHtml(description)}</small>
                </div>
                ${unlocked
                    ? '<i class="bi bi-check-circle-fill achievement-check"></i>'
                    : '<span class="achievement-locked">Locked</span>'}
            </div>
        `);
    }

    #updateProgress(achievements) {
        const total = achievements.length;
        const unlocked = achievements.filter(a => a.unlocked).length;
        this.progress.textContent = `${unlocked}/${total}`;
    }
}

customElements.define("achievements-panel", AchievementsPanel);
