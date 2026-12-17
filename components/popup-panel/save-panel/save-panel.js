import { popupPanel } from "popup-panel";

const panel = document.createElement("popup-panel");
panel.setAttribute("title", "Saving");
panel.setAttribute("meta", "");
panel.setAttribute("src", new URL("./save-panel.html", import.meta.url).href);
document.body.appendChild(panel);

popupPanel.register("saving", panel);

panel.addEventListener("popup-panel-ready", () => {
    wireSavingButtons();
}, { once: true });

function wireSavingButtons() {

    const root = panel.shadowRoot;
    if (!root) return;

    const downloadButton = root.getElementById("downloadSaveButton");
    const uploadButton   = root.getElementById("uploadSaveButton");
    const fileInput      = root.getElementById("uploadSaveInput");
    const status         = root.getElementById("savingStatus");
    if (!downloadButton || !uploadButton || !fileInput || !status) return;

    // DOWNLOAD JSON
    downloadButton.addEventListener("click", () => {
        const saveData = {
            username: window.playerHUD?.getUsername?.() ?? "Username",
            trophies: [],
            loot: []
        };

        const blob = new Blob([JSON.stringify(saveData, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = "FROGJUICE_SAVEDATA.json";
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);

        status.textContent = "Save downloaded!";
        panel.setMeta("Saved just now");
    });

    // OPEN FILE SELECTOR
    uploadButton.addEventListener("click", () => fileInput.click());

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
                window.playerHUD?.setUsername?.(data.username);
            }
            status.textContent = "Save loaded successfully!";
            panel.setMeta("Loaded from file");
        } catch (error) {
            status.textContent = "Invalid save file!";
            console.error(error);
        } finally {
            fileInput.value = "";
        }
    });
}

export const savingPanel = { panel };
window.savingPanel = savingPanel;