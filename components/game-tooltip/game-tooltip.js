// Game tooltip: builds, shows and hides the popup menu for a game.
// It knows nothing about covers or cards. The game container hooks in via initTooltip().

let activeGameId = "";
let initialized = false;

let handlers = {
    // Is this click target part of the thing that owns the tooltip? (e.g. the game's cover)
    isInsideOwner: (target, gameId) => false,
    // Called with the gameId when the page is clicked outside the owner
    onClickedOutside: (gameId) => {},
};

//#region PUBLIC API
export function initTooltip(options = {}) {
    handlers = { ...handlers, ...options };

    if (initialized) return;
    initialized = true;

    console.log("%c Add Click Listener", "color: lightyellow;");
    document.addEventListener("click", (e) => {
        if (!isTooltipActive()) return;
        if (handlers.isInsideOwner(e.target, activeGameId)) return;

        const gameId = activeGameId;
        handlers.onClickedOutside(gameId);
        hideTooltip();
    });
}

export function showTooltip(game, x, y) {
    hideTooltip();

    const tooltip = buildTooltipElement(game, x, y);
    document.body.appendChild(tooltip);
    activeGameId = game.gameId;
}

export function hideTooltip() {
    const existingTooltip = document.getElementById("gameTooltip");
    if (existingTooltip) {
        existingTooltip.remove();
        activeGameId = "";
    }
}

export function isTooltipActive() {
    return activeGameId != "";
}

export function getTooltipGameId() {
    return activeGameId;
}

export function isTooltipOpenFor(gameId) {
    return gameId == activeGameId;
}
//#endregion

//#region BUILD
function buildTooltipElement(game, x, y) {
    const tooltip = document.createElement("div");
    tooltip.id = "gameTooltip";
    tooltip.innerHTML = `
        <div class="game-tooltip-title">
            <i class="bi bi-joystick"></i>
            ${game.gameId}
        </div>
        ${buildOptionsHTML(game)}
    `;

    tooltip.style.position = "absolute";
    tooltip.style.left = x + "px";
    tooltip.style.top = y + "px";
    tooltip.style.background = "#222";
    tooltip.style.color = "#fff";
    tooltip.style.padding = "8px";
    tooltip.style.borderRadius = "6px";
    tooltip.style.zIndex = "9999";

    bindOptions(tooltip, game);

    return tooltip;
}

function buildOptionsHTML(game) {
    let options = "";

    const isMobile = navigator.userAgentData
        ? navigator.userAgentData.mobile
        : /Android|iPhone|iPad|iPod|Windows Phone/i.test(navigator.userAgent);

    const isPC = !isMobile;

    if (game.canBePlayed) {
        if (isPC) {
            options += `
                <div class="game-tooltip-option play-now-option" data-action="play">
                    <i class="bi bi-play-fill"></i>
                    Play
                </div>
            `;
        } else {
            options += `
                <div class="game-tooltip-option play-now-option disabled">
                    <i class="bi bi-pc-display"></i>
                    Can't be played on your device
                </div>
            `;
        }
    }

    if (true) {
        options += `
            <a class="game-tooltip-option" data-action="achievements">
                <i class="bi bi-trophy"></i>
                Achievements
            </a>
        `;
    }

    if (game.steamPage) {
        options += `
            <a class="game-tooltip-option"
            href="${game.steamPage}"
            target="_blank"
            rel="noopener noreferrer">
                <i class="bi bi-steam"></i>
                Steam page
            </a>
        `;
    }

    if (game.itchPage) {
        options += `
            <a class="game-tooltip-option"
            href="${game.itchPage}"
            target="_blank"
            rel="noopener noreferrer">
                <i class="bi bi-controller"></i>
                Itch.io page
            </a>
        `;
    }

    return options;
}

// Listeners instead of inline onclick strings, so game ids with quotes can't break them
function bindOptions(tooltip, game) {
    tooltip.querySelector('[data-action="play"]')?.addEventListener("click", () => {
        document.querySelector("unity-player").start(game.gameId);
    });

    tooltip.querySelector('[data-action="achievements"]')?.addEventListener("click", () => {
        document.querySelector("achievements-panel").show(game.gameId);
    });
}
//#endregion
