(() => {
    const map = {
        "imports": {
            "config": "./js/config.js",
            "popup-panel": "./components/popup-panel/popup-panel.js",
            "savedata-defaults": "./json/FROGJUICE_SAVEDATA_DEFAULTS.json",
            "dev-flags": "./components/dev-console/dev-flags.js",
        }
    };

    const script = Object.assign(document.createElement("script"), {
        type: "importmap",
        textContent: JSON.stringify(map)
    });

    document.currentScript.after(script);
})();