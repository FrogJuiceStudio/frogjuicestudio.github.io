import { games } from "./gamesData.js";

window.OnClickGame = OnClickGame;
window.OnHoverGame = OnHoverGame;
window.OnUnhoverGame = OnUnhoverGame;

let tooltipGameId = "";

Start();
async function Start(){
    await LoadTemplates();

    SortGames();
    BuildGameContainer();
    InitCovers();
    AddPageClickListener();
}

async function LoadTemplates(){
    const response = await fetch("components/games-container/games-container-child.html");
    const html = await response.text();

    const templateContainer = document.createElement("div");
    templateContainer.innerHTML = html;

    document.body.appendChild(templateContainer);
}


//#region START
function SortGames(){
    console.log("%c Sort Games", "color: lightyellow;");
    games.sort((a, b) => a.priority - b.priority);
}


function BuildGameContainer(){
    console.log("%c Build Game Container", "color: lightyellow;");

    const gameContainer = document.getElementById("game-container");
    const template = document.getElementById("game-card-template");

    games.forEach(game => {
        if(game.displayName == "") game.displayName = game.gameId;

        // Clone HTML template
        const clone = template.content.cloneNode(true);

        // NAME
        clone.querySelector("[data-display-name]").textContent = game.displayName;

        // ICONS
        var icons = "";

        if(game.canBePlayed)
            icons += `<i class="bi bi-play-fill game-icon" title="Playable in Browser"></i>`;

        if(game.steamPage)
            icons += `<i class="bi bi-steam game-icon" title="Available on Steam"></i>`;

        if(game.itchPage)
            icons += `<i class="bi bi-controller game-icon" title="Available on Itch.io"></i>`;

        clone.querySelector("[data-icons]").innerHTML = icons;

        // COVER
        const video = clone.querySelector("[data-game-id]");

        video.id = game.gameId;
        video.src = `myGames/${game.gameId}/${game.gameId}.webm`;
        video.poster = `myGames/${game.gameId}/frame0000.png`;

        // INTERACTION
        const card = clone.querySelector("[data-game-card]");

        card.onclick = () => OnClickGame(game.gameId);
        card.onmouseenter = () => OnHoverGame(game.gameId);
        card.onmouseout = () => OnUnhoverGame(game.gameId);

        // APPEND
        gameContainer.appendChild(clone);
    });
}


function InitCovers(){
    console.log("%c Init Covers", "color: lightyellow;");
    games.forEach(game => {
        // console.log("%c  - Cover ["+game.gameId+"]", "color: lightyellow;");
        var gameElement = document.getElementById(game.gameId);
        gameElement.currentTime = .75;
    });
}

function AddPageClickListener() {
    console.log("%c Add Click Listener", "color: lightyellow;");
    document.addEventListener("click", (e) => {
        if(!IsTooltipActive()) return;
        if(e.target.closest(`#${CSS.escape(tooltipGameId)}`)) return;
        OnPageWasClickedOutsideGames();
    });
}
//#endregion

//#region UTIL
function GetGameById(gameId){
    var game = games.find(g => g.gameId === gameId);
    return game;
}

function EqualsTooltipId(gameId){
    return gameId == tooltipGameId;
}

function IsTooltipActive(){
    return tooltipGameId != "";
}
//#endregion

//#region COVER INTERACTION
function PlayAnim(gameId){
    var gameElement = document.getElementById(gameId);
    if(!gameElement) return;
    gameElement.play();
    gameElement.style.zIndex = 1;
    gameElement.style.transform = "scale(1.2)";
    gameElement.parentElement.style.zIndex = 1;
}

function StopAnim(gameId){
    var gameElement = document.getElementById(gameId);
    if(!gameElement) return;
    gameElement.pause();
    gameElement.currentTime = .75;
    gameElement.style.zIndex = 0;
    gameElement.style.transform = "scale(1)";
    gameElement.parentElement.style.zIndex = 0;
}

function OnHoverGame(gameId){
    if(EqualsTooltipId(gameId)) return;
    if(IsTooltipActive()){
        console.log("Tooltip still open ["+tooltipGameId+"]");
        StopAnim(tooltipGameId);
        RemoveExistingTooltip();
    }

    console.log("%c > ENTER ["+gameId+"]", "color: lightblue;");
    PlayAnim(gameId);
}

function OnUnhoverGame(gameId){
    if(EqualsTooltipId(gameId)) return;
    
    console.log("%c > LEAVE ["+gameId+"]", "color: orange;");
    StopAnim(gameId);
}

function OnClickGame(gameId){
    console.log("%c > CLICK ["+gameId+"]", "color: lightgreen;");
    var game = GetGameById(gameId);
    RemoveExistingTooltip();
    var optionsHTML = BuildTooltipOptionsHTML(game);
    var tooltip = BuildTooltipElement(game, optionsHTML);    
    ActivateTooltip(tooltip, game);
}
//#endregion

//#region TOOLTIP
function BuildTooltipOptionsHTML(game){
    // Build options dynamically
    var options = "";

    var isMobile = navigator.userAgentData
    ? navigator.userAgentData.mobile
    : /Android|iPhone|iPad|iPod|Windows Phone/i.test(navigator.userAgent);

    var isPC = !isMobile;

    if (game.canBePlayed) {
        if (isPC) {
            options += `
                <div class="game-tooltip-option play-now-option"
                    onclick="document.querySelector('unity-player').start('${game.gameId}')"')">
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
            <a class="game-tooltip-option"
                onclick="document.querySelector('achievements-panel').show('${game.gameId}')">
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

function BuildTooltipElement(game, options){
    var tooltip = document.createElement("div");
    tooltip.id = "gameTooltip";   
    tooltip.innerHTML = `
        <div class="game-tooltip-title">
            <i class="bi bi-joystick"></i>
            ${game.gameId}
        </div>
        ${options}
    `;

    tooltip.style.position = "absolute";
    tooltip.style.left = event.pageX + "px";
    tooltip.style.top = event.pageY + "px";
    tooltip.style.background = "#222";
    tooltip.style.color = "#fff";
    tooltip.style.padding = "8px";
    tooltip.style.borderRadius = "6px";
    tooltip.style.zIndex = "9999";

    return tooltip;
}

function ActivateTooltip(tooltip, game){
    document.body.appendChild(tooltip);
    tooltipGameId = game.gameId;
}

function OnPageWasClickedOutsideGames(){
    StopAnim(tooltipGameId);
    RemoveExistingTooltip();
}

function RemoveExistingTooltip(){
    var existingTooltip = document.getElementById("gameTooltip");
    if (existingTooltip) {
        existingTooltip.remove();
        tooltipGameId = "";
    }
}
//#endregion

//#region TOOLTIP INTERACTION
function OnShowAchievements(gameId){
    console.log("OnShowAchievements");
}
//#endregion
