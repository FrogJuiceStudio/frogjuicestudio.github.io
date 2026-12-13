import { games } from "./gamesData.js";
import {
    initTooltip,
    showTooltip,
    hideTooltip,
    isTooltipActive,
    getTooltipGameId,
    isTooltipOpenFor,
} from "../game-tooltip/game-tooltip.js";

window.OnClickGame = OnClickGame;
window.OnHoverGame = OnHoverGame;
window.OnUnhoverGame = OnUnhoverGame;

Start();
async function Start(){
    try {
        ReportBoot("Booting up...", 0.05);
        await LoadTemplates();

        ReportBoot("Loading game data...", 0.2);
        SortGames();
        BuildGameContainer();
        InitCovers();
        InitTooltip();

        ReportBoot("Loading game data...", 0.3);
        await WaitForPosters();
    } finally {
        // Tells the boot screen the site is ready (also if something above failed).
        // The flag covers the case where the boot screen starts listening late.
        window.__siteReady = true;
        window.dispatchEvent(new Event("site-ready"));
    }
}

// Reports loading progress to the boot screen, which shows the text and fills
// its progress bar. progress goes from 0 to 1. The last report is also kept on
// window so a boot screen that starts listening late can still pick it up.
function ReportBoot(text, progress){
    window.__bootStatus = { text, progress };
    window.dispatchEvent(new CustomEvent("site-status", { detail: { text, progress } }));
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

        card.onclick = (e) => OnClickGame(game.gameId, e);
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

// Resolves once every cover poster has loaded. A poster that fails to load
// (missing file) counts as done too, so one bad image can't block the site.
// Reports progress to the boot screen after each poster (30% to 100%).
function WaitForPosters(){
    console.log("%c Wait For Posters", "color: lightyellow;");

    const total = games.length;
    let done = 0;

    const loads = games.map(game => new Promise(resolve => {
        const finish = () => {
            done++;
            ReportBoot("Loading game data...", 0.3 + 0.7 * (done / total));
            resolve();
        };

        const video = document.getElementById(game.gameId);
        if(!video || !video.poster) return finish();

        // Preloading through an Image puts the file in the browser cache,
        // so the <video poster> shows instantly afterwards
        const img = new Image();
        img.onload = img.onerror = finish;
        img.src = video.poster;
    }));

    return Promise.all(loads);
}

// The tooltip handles its own page-click listener. The container only tells it
// what counts as "inside" (the game's cover) and what to do when it was clicked outside.
function InitTooltip(){
    initTooltip({
        isInsideOwner: (target, gameId) => !!target.closest(`#${CSS.escape(gameId)}`),
        onClickedOutside: (gameId) => StopAnim(gameId),
    });
}
//#endregion

//#region UTIL
function GetGameById(gameId){
    var game = games.find(g => g.gameId === gameId);
    return game;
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
    if(isTooltipOpenFor(gameId)) return;
    if(isTooltipActive()){
        console.log("Tooltip still open ["+getTooltipGameId()+"]");
        StopAnim(getTooltipGameId());
        hideTooltip();
    }

    console.log("%c > ENTER ["+gameId+"]", "color: lightblue;");
    PlayAnim(gameId);
}

function OnUnhoverGame(gameId){
    if(isTooltipOpenFor(gameId)) return;

    console.log("%c > LEAVE ["+gameId+"]", "color: orange;");
    StopAnim(gameId);
}

// After a click the tooltip takes over
function OnClickGame(gameId, e = window.event){
    console.log("%c > CLICK ["+gameId+"]", "color: lightgreen;");
    var game = GetGameById(gameId);
    showTooltip(game, e.pageX, e.pageY);
}
//#endregion