(() => {
    const map = {
        "imports": {
            "config": "./js/config.js",
            "savedata-defaults": "./json/FROGJUICE_SAVEDATAT_DEFAULTS.json",
            "popup-panel": "./components/popup-panel/popup-panel.js"
        }
    };

    const script = Object.assign(document.createElement("script"), {
        type: "importmap",
        textContent: JSON.stringify(map)
    });

    document.currentScript.after(script);
})();