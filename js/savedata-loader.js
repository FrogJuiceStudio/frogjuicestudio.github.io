export const savedataReady = InitLocalStorage().catch(e => {
    console.error("Savedata loader error:", e);
});

async function InitLocalStorage() {
    // 1. load defaults
    const res = await fetch(CONFIG.SAVEDATA_DEFAULTS_PATH);
    if (!res.ok) throw new Error("Failed to load template.json");
    const defaults = await res.json();

    // 2. load storage (tolerate missing/corrupt)
    let stored = null;
    try {
        const raw = localStorage.getItem(CONFIG.SAVEDATA_KEY);
        stored = raw ? JSON.parse(raw) : null;
    } catch (e) {
        console.warn("Corrupt savedata, reinitializing from defaults.", e);
    }

    // First run: seed with defaults
    if (stored === null) {
        localStorage.setItem(CONFIG.SAVEDATA_KEY, JSON.stringify(defaults));
        return defaults;
    }

    // 3. backfill missing fields from defaults (stored wins)
    BackfillMissing(stored, defaults);

    // 4. write back
    localStorage.setItem(CONFIG.SAVEDATA_KEY, JSON.stringify(stored));
    return stored;
}

// Copy keys from `defaults` into `stored` ONLY where stored is missing.
// Objects recurse; arrays/primitives are copied whole if missing.
function BackfillMissing(stored, defaults) {
    for (const key of Object.keys(defaults)) {
        const d = defaults[key];
        const s = stored[key];

        if (s === undefined || s === null) {
            // missing → clone default in (avoid shared references)
            stored[key] = structuredClone(d);
            continue;
        }

        const bothPlainObjects =
            d && s && typeof d === "object" && typeof s === "object" &&
            !Array.isArray(d) && !Array.isArray(s);

        if (bothPlainObjects) {
            BackfillMissing(s, d);
        }
        // else: stored value exists and types don't both recurse → keep stored
    }
}