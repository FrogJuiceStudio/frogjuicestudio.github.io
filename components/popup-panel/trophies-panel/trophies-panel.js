import { popupPanel } from "../popup-panel.js";
// import { CONFIG } from "../../../js/config.js";
import { CONFIG } from "config";

const STORAGE_KEY = CONFIG.SAVEDATA_KEY;   // ← change if your save key is different

// Build the panel and register it
const panel = document.createElement("popup-panel");
panel.setAttribute("title", "Trophies");
panel.setAttribute("src", new URL("./trophies-panel.html", import.meta.url).href);
document.body.appendChild(panel);

popupPanel.register("trophies", panel);

panel.addEventListener("popup-panel-ready", () => {
    render();
}, { once: true });


// ---- Data ----

function readSave() {
    const raw = localStorage.getItem(STORAGE_KEY);
    console.log("key:", STORAGE_KEY);
    console.log("raw:", raw);
    console.log("parsed:", JSON.parse(raw || "null"));

    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return null;
        return JSON.parse(raw);
    } catch {
        return null;
    }
}

function getTabs(save) {
    const tabs = [];

    // Website achievements tab
    tabs.push({
        id: "website",
        label: "Website",
        achievements: save?.websiteAchievements || []
    });

    // One tab per game
    (save?.games || []).forEach(game => {
        tabs.push({
            id: `game:${game.gameId}`,
            label: game.gameId,
            achievements: game.achievements || []
        });
    });

    return tabs;
}

// Pick an icon for an achievement based on its id — simple mapping
function iconFor(achievement) {
    const id = (achievement.id || "").toLowerCase();
    if (id.includes("welcome")) return "🏆";
    if (id.includes("display")) return "👀";
    if (id.includes("egg") || id.includes("secret")) return "🥚";
    if (id.includes("play")) return "🎮";
    if (id.includes("complete")) return "✅";
    return "⭐";
}


// ---- Render ----

let activeTabId = null;

function render() {

    const root = panel.shadowRoot;
    if (!root) return;

    const tabsEl   = root.getElementById("trophyTabs");
    const listEl   = root.getElementById("trophyList");
    const emptyEl  = root.getElementById("trophyEmpty");
    if (!tabsEl || !listEl || !emptyEl) return;

    const save = readSave();
    const tabs = getTabs(save);

    // If no tab is active yet, default to Website (first tab)
    if (!activeTabId || !tabs.find(t => t.id === activeTabId)) {
        activeTabId = tabs[0]?.id ?? null;
    }

    // Render tabs
    tabsEl.innerHTML = tabs.map(tab => {
        const total = tab.achievements.length;
        const unlocked = tab.achievements.filter(a => a.unlocked).length;
        const count = total > 0 ? `${unlocked}/${total}` : "";

        return `
            <button type="button"
                class="trophy-tab ${tab.id === activeTabId ? "active" : ""}"
                data-tab="${escapeAttr(tab.id)}"
                role="tab"
                aria-selected="${tab.id === activeTabId}">
                ${escapeHtml(tab.label)}${count ? `<span class="tab-count">${count}</span>` : ""}
            </button>
        `;
    }).join("");

    // Wire tab clicks
    tabsEl.querySelectorAll(".trophy-tab").forEach(btn => {
        btn.addEventListener("click", () => {
            const id = btn.dataset.tab;
            if (id && id !== activeTabId) {
                activeTabId = id;
                render();
            }
        });
    });

    // Render the active tab's achievements
    const activeTab = tabs.find(t => t.id === activeTabId);
    const achievements = activeTab?.achievements || [];

    // Update header meta with the active tab's unlocked/total
    if (achievements.length > 0) {
        const unlocked = achievements.filter(a => a.unlocked).length;
        panel.setMeta(`${unlocked}/${achievements.length}`);
    } else {
        panel.setMeta("");
    }

    if (achievements.length === 0) {
        listEl.innerHTML = "";
        emptyEl.hidden = false;
        return;
    }

    emptyEl.hidden = true;

    listEl.innerHTML = achievements.map(a => `
        <li class="trophy-row ${a.unlocked ? "unlocked" : "locked"}">
            <span class="trophy-icon" aria-hidden="true">${iconFor(a)}</span>
            <span class="trophy-info">
                <span class="trophy-name">${escapeHtml(a.title)}</span>
                <span class="trophy-desc">${escapeHtml(a.description)}</span>
            </span>
            <span class="trophy-state">${a.unlocked ? "Unlocked" : "Locked"}</span>
        </li>
    `).join("");
}


// ---- Helpers ----

function escapeHtml(s) {
    return String(s ?? "").replace(/[&<>"']/g, c => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[c]));
}

function escapeAttr(s) {
    return escapeHtml(s);
}


// ---- Public API ----

export const trophiesPanel = {
    panel,
    render,                          // re-render from current localStorage save
    setActiveTab(tabId) {            // switch tab programmatically
        activeTabId = tabId;
        render();
    }
};

window.trophiesPanel = trophiesPanel;