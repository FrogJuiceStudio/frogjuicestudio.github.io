(() => {
    const loadedScripts = [];

    document.addEventListener("load", event => {
        if (event.target instanceof HTMLScriptElement) {
            const filename = event.target.src
                ? new URL(event.target.src).pathname.split("/").pop()
                : "inline script";

            loadedScripts.push({
                filename,
                path: event.target.src || "inline",
                type: event.target.type || "classic"
            });
        }
    }, true);

    window.addEventListener("load", () => {
        console.groupCollapsed(
            `%c[SCRIPT LOGGER] ${loadedScripts.length} scripts loaded`,
            "color: #949494; font-weight: bold;"
        );

        loadedScripts.forEach(script => {
            console.log(script.filename);
        });

        console.groupEnd();
    });
})();