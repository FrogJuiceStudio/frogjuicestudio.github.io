const SHOW_EVENT = "notification-bar:show";

/**
    NOTFICATION CALL:
        import { notify } from ".../notification-bar.js";
        notify("Saved!", { type: "success", duration: 3000 });

    NOTFICATION EVENT:
        window.dispatchEvent(new CustomEvent("notification-bar:show", {
            detail: { message: "Saved!" }
        }));
 */

export function notify(message, options = {}) {
    window.dispatchEvent(
        new CustomEvent(SHOW_EVENT, {
            detail: { message, ...options }
        })
    );
}

class NotificationBar extends HTMLElement {

    constructor() {
        super();

        this.attachShadow({ mode: "open" });

        this.DISPLAY_TIME = 4000;   // default ms before auto-dismiss
        this.MAX_VISIBLE = 5;       // oldest is dismissed beyond this
        this.ANIMATION_TIME = 600;

        this.initialized = false;
        this.container = null;

        this.handleShowEvent = this.handleShowEvent.bind(this);
    }

    async connectedCallback() {
        if (this.initialized) return;
        this.initialized = true;

        try {
            await this.loadComponent();

            this.container = this.shadowRoot.querySelector(
                "#notification-container"
            );

            window.addEventListener(SHOW_EVENT, this.handleShowEvent);

        } catch (error) {
            console.error("Failed to load notification bar:", error);
        }
    }

    disconnectedCallback() {
        window.removeEventListener(SHOW_EVENT, this.handleShowEvent);
        this.initialized = false;
    }

    // LOAD HTML AND CSS

    async loadComponent() {
        const basePath = new URL("./", import.meta.url);

        const [htmlResponse, cssResponse] = await Promise.all([
            fetch(new URL("notification-bar.html", basePath)),
            fetch(new URL("notification-bar.css", basePath))
        ]);

        if (!htmlResponse.ok || !cssResponse.ok) {
            throw new Error("Could not load notification bar files.");
        }

        const html = await htmlResponse.text();
        const css = await cssResponse.text();

        const style = document.createElement("style");
        style.textContent = css;
        this.shadowRoot.append(style);

        const template = document.createElement("template");
        template.innerHTML = html;
        this.shadowRoot.append(template.content.cloneNode(true));
    }

    // CREATE NOTIFICATION

    createNotification(message, type) {
        const notification = document.createElement("div");

        notification.className = "notification";
        if (type) notification.classList.add(type);

        notification.textContent = message || "";

        notification.addEventListener("click", () => {
            this.removeNotification(notification);
        });

        return notification;
    }

    // MOVE ELEMENTS FROM THEIR OLD POSITIONS TO THEIR NEW ONES (FLIP)

    animateFromPositions(oldPositions) {
        oldPositions.forEach(({ element, rect }) => {
            if (!element.isConnected) return;

            const deltaY = rect.top - element.getBoundingClientRect().top;
            if (deltaY === 0) return;

            element.animate(
                [
                    { transform: `translateY(${deltaY}px)` },
                    { transform: "translateY(0)" }
                ],
                {
                    duration: this.ANIMATION_TIME,
                    easing: "cubic-bezier(.16, 1, .3, 1)"
                }
            );
        });
    }

    capturePositions() {
        return [...this.container.children]
            .filter(element => !element.dataset.leaving)
            .map(element => ({
                element,
                rect: element.getBoundingClientRect()
            }));
    }

    // SHOW NOTIFICATION

    showNotification(message, { type = "", duration } = {}) {
        if (!this.container) return;

        // Too many on screen? Dismiss the oldest.
        const active = [...this.container.children].filter(
            element => !element.dataset.leaving
        );
        if (active.length >= this.MAX_VISIBLE) {
            this.removeNotification(active[0]);
        }

        // CAPTURE CURRENT POSITIONS

        const oldPositions = this.capturePositions();

        // ADD NEW NOTIFICATION

        const notification = this.createNotification(message, type);
        this.container.appendChild(notification);

        // FORCE LAYOUT

        this.container.offsetHeight;

        // PUSH EXISTING NOTIFICATIONS UP

        this.animateFromPositions(oldPositions);

        // SLIDE NEW NOTIFICATION IN

        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                notification.classList.add("show");
            });
        });

        // REMOVE AFTER DISPLAY TIME

        setTimeout(() => {
            this.removeNotification(notification);
        }, duration ?? this.DISPLAY_TIME);
    }

    // REMOVE NOTIFICATION

    removeNotification(notification) {
        if (!notification.isConnected || notification.dataset.leaving) return;

        notification.dataset.leaving = "true";

        // Slide the leaving one back down...
        notification.classList.remove("show");

        const finish = () => {
            if (!notification.isConnected) return;

            // ...then close the gap: older notifications above it settle down.
            const oldPositions = this.capturePositions();
            notification.remove();
            this.animateFromPositions(oldPositions);
        };

        // Fallback in case transitionend never fires (e.g. hidden tab)
        const fallback = setTimeout(finish, this.ANIMATION_TIME + 100);

        notification.addEventListener("transitionend", event => {
            if (event.propertyName !== "transform") return;
            clearTimeout(fallback);
            finish();
        }, { once: true });
    }

    // HANDLE EVENTS FROM ANY SCRIPT

    handleShowEvent(event) {
        const data = event.detail;
        if (!data || !data.message) return;

        this.showNotification(data.message, {
            type: data.type,
            duration: data.duration
        });
    }

    // PUBLIC METHOD

    show(message, options) {
        this.showNotification(message, options);
    }
}

customElements.define("notification-bar", NotificationBar);
