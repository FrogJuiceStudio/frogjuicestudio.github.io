
import { popupPanel } from "popup-panel";
import { CONFIG } from "config";

const STORAGE_KEY = CONFIG.SAVEDATA_KEY;

// --------------------------------------------------
// Create popup
// --------------------------------------------------

const panel = document.createElement("popup-panel");

panel.setAttribute("title", "Trophies");
panel.setAttribute(
    "src",
    new URL("./trophies-panel.html", import.meta.url).href
);

document.body.appendChild(panel);
popupPanel.register("trophies", panel);

// --------------------------------------------------
// State
// --------------------------------------------------

let activeTabId = "website";
let isReady = false;

// --------------------------------------------------
// Save data
// --------------------------------------------------

function readSave() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        return raw ? JSON.parse(raw) : null;
    } catch (error) {
        console.error("Could not read trophy save data:", error);
        return null;
    }
}

// --------------------------------------------------
// Tabs
// --------------------------------------------------

function getTabs(save) {
    const tabs = [
        {
            id: "website",
            label: "Website",
            achievements: Array.isArray(save?.websiteAchievements)
                ? save.websiteAchievements
                : []
        }
    ];

    const games = Array.isArray(save?.games) ? save.games : [];

    games.forEach(game => {
        if (!game || game.gameId == null) return;

        const gameId = String(game.gameId);

        tabs.push({
            id: `game:${gameId}`,
            label: gameId,
            image: `myGames/${encodeURIComponent(gameId)}/frame0000.png`,
            achievements: Array.isArray(game.achievements)
                ? game.achievements
                : []
        });
    });

    return tabs;
}

// --------------------------------------------------
// Achievement icons
// --------------------------------------------------

function iconFor(achievement) {
    const id = String(achievement?.id || "").toLowerCase();

    if (id.includes("welcome")) return "🏆";
    if (id.includes("display")) return "👀";
    if (id.includes("egg") || id.includes("secret")) return "🥚";
    if (id.includes("play")) return "🎮";
    if (id.includes("complete")) return "✅";

    return "⭐";
}

// --------------------------------------------------
// Progress
// --------------------------------------------------

function getProgress(achievements) {
    const total = achievements.length;

    const unlocked = achievements.filter(
        achievement => achievement.unlocked
    ).length;

    return {
        total,
        unlocked,
        percentage: total > 0
            ? (unlocked / total) * 100
            : 0
    };
}

// --------------------------------------------------
// Rendering
// --------------------------------------------------

function render() {
    const root = panel.shadowRoot;

    if (!root || !isReady) return;

    const tabsEl = root.getElementById("trophyTabs");
    const listEl = root.getElementById("trophyList");
    const emptyEl = root.getElementById("trophyEmpty");

    const progressText = root.getElementById("trophyProgressText");
    const progressFill = root.getElementById("trophyProgressFill");

    if (!tabsEl || !listEl || !emptyEl) return;

    const save = readSave();
    const tabs = getTabs(save);

    // Keep selected tab if it still exists.
    if (!tabs.some(tab => tab.id === activeTabId)) {
        activeTabId = tabs[0]?.id ?? null;
    }

    // --------------------------------------------------
    // Active tab progress
    // --------------------------------------------------

    const activeTab = tabs.find(tab => tab.id === activeTabId);
    const achievements = activeTab?.achievements || [];

    const progress = getProgress(achievements);

    if (progressText) {
        progressText.textContent =
            `${progress.unlocked} / ${progress.total} unlocked`;
    }

    if (progressFill) {
        progressFill.style.width = `${progress.percentage}%`;
    }

    panel.setMeta(
        progress.total > 0
            ? `${progress.unlocked}/${progress.total}`
            : ""
    );

    // --------------------------------------------------
    // Render tabs
    // --------------------------------------------------

    tabsEl.innerHTML = tabs.map(tab => {
        const tabProgress = getProgress(tab.achievements);
        const selected = tab.id === activeTabId;

        // Website tab
        if (tab.id === "website") {
            return `
                <button
                    type="button"
                    class="trophy-tab website-tab ${selected ? "active" : ""}"
                    data-tab="${escapeAttr(tab.id)}"
                    role="tab"
                    aria-selected="${selected}"
                >
                    <span class="website-tab-icon">🌐</span>
                    <span>Website</span>
                </button>
            `;
        }

        // Game cover tab
        return `
            <button
                type="button"
                class="trophy-tab game-tab ${selected ? "active" : ""}"
                data-tab="${escapeAttr(tab.id)}"
                role="tab"
                aria-label="${escapeAttr(tab.label)}"
                aria-selected="${selected}"
                title="${escapeAttr(tab.label)}"
            >
                <img
                    class="game-tab-cover"
                    src="${escapeAttr(tab.image)}"
                    alt="${escapeAttr(tab.label)}"
                    loading="lazy"
                >

                <span class="game-tab-count">
                    ${tabProgress.unlocked}/${tabProgress.total}
                </span>
            </button>
        `;
    }).join("");

    // Tab click events
    tabsEl.querySelectorAll(".trophy-tab").forEach(button => {
        button.addEventListener("click", () => {
            const id = button.dataset.tab;

            if (!id || id === activeTabId) return;

            activeTabId = id;
            render();
        });
    });

    // --------------------------------------------------
    // Empty state
    // --------------------------------------------------

    if (achievements.length === 0) {
        listEl.innerHTML = "";
        emptyEl.hidden = false;
        return;
    }

    emptyEl.hidden = true;

    // --------------------------------------------------
    // Achievement rows
    // --------------------------------------------------

    listEl.innerHTML = achievements.map(achievement => {
        const isUnlocked = Boolean(achievement.unlocked);

        return `
            <li class="trophy-row ${isUnlocked ? "unlocked" : "locked"}">

                <span class="trophy-icon" aria-hidden="true">
                    ${iconFor(achievement)}
                </span>

                <span class="trophy-info">

                    <span class="trophy-name">
                        ${escapeHtml(achievement.title || "Untitled achievement")}
                    </span>

                    <span class="trophy-description">
                        ${escapeHtml(achievement.description || "")}
                    </span>

                </span>

                <span class="trophy-state">
                    ${isUnlocked ? "Unlocked" : "Locked"}
                </span>

            </li>
        `;
    }).join("");
}

// --------------------------------------------------
// HTML escaping
// --------------------------------------------------

function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

function escapeAttr(value) {
    return escapeHtml(value);
}

// --------------------------------------------------
// Initialization
// --------------------------------------------------

panel.addEventListener("popup-panel-ready", () => {
    isReady = true;
    render();
}, { once: true });

// --------------------------------------------------
// Public API
// --------------------------------------------------

export const trophiesPanel = {
    panel,
    render,

    setActiveTab(tabId) {
        activeTabId = tabId;

        if (isReady) {
            render();
        }
    },

    getActiveTab() {
        return activeTabId;
    }
};

window.trophiesPanel = trophiesPanel;
