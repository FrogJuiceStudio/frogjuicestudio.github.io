
import { CONFIG } from "../../js/config.js";

class AchievementNotification extends HTMLElement {

    constructor() {
        super();

        this.attachShadow({ mode: "open" });

        this.STORAGE_KEY = CONFIG.ACHIEVEMENT_EVENT_STORAGE_KEY;
        this.DISPLAY_TIME = 5000;

        this.initialized = false;
        this.container = null;
        this.achievementSound = null;

        this.handleStorage = this.handleStorage.bind(this);

        this.handleAchievement = this.handleAchievement.bind(this);
    }

    async connectedCallback() {
        if (this.initialized) return;
        this.initialized = true;

        try {
            await this.loadComponent();

            this.container = this.shadowRoot.querySelector(
                "#achievement-container"
            );

            this.initializeSound();

            // Listen for achievements from other tabs
            window.addEventListener("storage", this.handleStorage);

            // Listen for achievements from this tab
            window.addEventListener(
                "achievement-unlocked",
                this.handleAchievement
            );

        } catch (error) {
            console.error(
                "Failed to load achievement notification:",
                error
            );
        }
    }

    disconnectedCallback() {
        window.removeEventListener("storage", this.handleStorage);

        window.removeEventListener(
            "achievement-unlocked",
            this.handleAchievement
        );
    }

    // LOAD HTML AND CSS

    async loadComponent() {
        const basePath = new URL("./", import.meta.url);

        const [htmlResponse, cssResponse] = await Promise.all([
            fetch(new URL("achievement-notification.html", basePath)),
            fetch(new URL("achievement-notification.css", basePath))
        ]);

        if (!htmlResponse.ok || !cssResponse.ok) {
            throw new Error(
                "Could not load achievement notification files."
            );
        }

        const html = await htmlResponse.text();
        const css = await cssResponse.text();

        const style = document.createElement("style");
        style.textContent = css;

        this.shadowRoot.append(style);

        const template = document.createElement("template");
        template.innerHTML = html;

        this.shadowRoot.append(
            template.content.cloneNode(true)
        );
    }

    // INITIALIZE SOUND

    initializeSound() {
        const soundUrl = new URL(
            "../../sounds/achievement.wav",
            import.meta.url
        );

        this.achievementSound = new Audio(soundUrl.href);
        this.achievementSound.volume = 0.5;
        this.achievementSound.preload = "auto";
    }

    // CREATE ACHIEVEMENT

    createAchievement(name, description) {
        const achievement = document.createElement("div");

        achievement.className = "achievement";

        achievement.innerHTML = `
            <div class="icon">🏆</div>

            <div class="content">
                <div class="label">Achievement Unlocked!</div>
                <div class="name"></div>
                <div class="description"></div>
            </div>
        `;

        achievement.querySelector(".name").textContent =
            name || "Achievement";

        achievement.querySelector(".description").textContent =
            description || "You unlocked an achievement.";

        return achievement;
    }

    // SHOW ACHIEVEMENT

    showAchievement(name, description) {
        if (!this.container) return;

        console.log("showAchievement");

        // PLAY ACHIEVEMENT SOUND

        if (this.achievementSound.readyState >= 2) {
            this.achievementSound.currentTime = 0;

            this.achievementSound.play().catch(error => {
                console.warn(
                    "Achievement sound playback failed:",
                    error
                );
            });
        } else {
            this.achievementSound.load();
        }

        // CAPTURE CURRENT POSITIONS

        const existing = [...this.container.children];

        const oldPositions = existing.map(element => ({
            element,
            rect: element.getBoundingClientRect()
        }));

        // CREATE NEW NOTIFICATION

        const achievement = this.createAchievement(
            name,
            description
        );

        this.container.appendChild(achievement);

        // FORCE LAYOUT

        this.container.offsetHeight;

        // ANIMATE EXISTING NOTIFICATIONS UPWARDS

        oldPositions.forEach(({ element, rect }) => {
            const newRect = element.getBoundingClientRect();
            const deltaY = rect.top - newRect.top;

            if (deltaY === 0) return;

            element.animate(
                [
                    { transform: `translateY(${deltaY}px)` },
                    { transform: "translateY(0)" }
                ],
                {
                    duration: 600,
                    easing: "cubic-bezier(.16, 1, .3, 1)"
                }
            );
        });

        // SLIDE NEW NOTIFICATION IN

        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                achievement.classList.add("show");
            });
        });

        // REMOVE AFTER DISPLAY TIME

        setTimeout(() => {
            this.removeAchievement(achievement);
        }, this.DISPLAY_TIME);
    }

    // REMOVE ACHIEVEMENT

    removeAchievement(achievement) {
        if (!achievement.isConnected) return;

        achievement.classList.remove("show");

        achievement.addEventListener("transitionend", event => {
            if (event.propertyName === "transform") {
                achievement.remove();
            }
        }, { once: true });
    }

    // HANDLE SAME-TAB ACHIEVEMENT EVENTS

    handleAchievement(event) {
        const data = event.detail;

        if (!data) return;

        this.showAchievement(
            data.name,
            data.description
        );
    }

    // HANDLE CROSS-TAB STORAGE EVENTS

    handleStorage(event) {
        if (event.key !== this.STORAGE_KEY || !event.newValue) {
            return;
        }

        try {
            const data = JSON.parse(event.newValue);

            this.showAchievement(
                data.name,
                data.description
            );

        } catch (error) {
            console.error(
                "Invalid achievement event:",
                error
            );
        }
    }

    // PUBLIC METHOD

    show(name, description) {
        this.showAchievement(name, description);
    }
}

customElements.define(
    "achievement-notification",
    AchievementNotification
);
