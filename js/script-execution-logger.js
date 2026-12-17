(() => {
        console.log("[SCRIPT LOGGER] Initialized!");
    const originalAppendChild = Node.prototype.appendChild;

    Node.prototype.appendChild = function (element) {
        if (element instanceof HTMLScriptElement) {
            console.log("[SCRIPT ADDED]", element.src || "inline script");
        }

        return originalAppendChild.call(this, element);
    };

    const originalInsertBefore = Node.prototype.insertBefore;

    Node.prototype.insertBefore = function (element, reference) {
        if (element instanceof HTMLScriptElement) {
            console.log("[SCRIPT INSERTED]", element.src || "inline script");
        }

        return originalInsertBefore.call(this, element, reference);
    };

        document.addEventListener("load", event => {
        if (event.target instanceof HTMLScriptElement) {
                const filename = new URL(event.target.src).pathname.split("/").pop();

                console.log(`[SCRIPT LOADED] ${filename}`);
        }
        }, true);

    document.addEventListener("error", event => {
        if (event.target instanceof HTMLScriptElement) {
            console.error("[SCRIPT FAILED]", event.target.src);
        }
    }, true);
})();