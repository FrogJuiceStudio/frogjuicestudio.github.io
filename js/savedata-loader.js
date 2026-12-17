import { DevFlags } from "dev-flags";
import { CONFIG } from "config";

if (DevFlags.dev) {
    console.log("Dev mode enabled!");
}
InitLocalStorage().catch(error => {
    console.error("Savedata loader error:", error);
});

async function InitLocalStorage() {
    // Load template
    const response = await fetch(CONFIG.SAVEDATA_DEFAULTS_PATH);

    if (!response.ok) {
        throw new Error("Failed to load template.json");
    }

    const template = await response.json();

    // Get existing localStorage data
    const stored = localStorage.getItem(CONFIG.SAVEDATA_KEY);

    // No savedata: initialize with full template
    if (stored === null) {
        localStorage.setItem(
            CONFIG.SAVEDATA_KEY,
            JSON.stringify(template)
        );

        if (DevFlags.debug) {
            console.log("Savedata initialized from template.");
        }

        return;
    }

    const saved = JSON.parse(stored);

    FillMissingStorageFields(saved, template);

    // Update localStorage
    localStorage.setItem(
        CONFIG.SAVEDATA_KEY,
        JSON.stringify(saved)
    );

    if (DevFlags.debug) {
        console.log("Savedata successfully updated.");
    }
}

// Fill missing fields recursively
function FillMissingStorageFields(data, defaults) {
    for (const key of Object.keys(defaults)) {

        if (
            data[key] === undefined ||
            data[key] === null
        ) {
            data[key] = defaults[key];
        }

        else if (
            typeof defaults[key] === "object" &&
            defaults[key] !== null &&
            !Array.isArray(defaults[key]) &&
            typeof data[key] === "object" &&
            data[key] !== null &&
            !Array.isArray(data[key])
        ) {
            fillMissingFields(data[key], defaults[key]);
        }
    }

    return data;
}

