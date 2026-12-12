// JuiceBox boot screen — Click to start → Explode → text animation
// Load as a CLASSIC script in <head> (no type="module").
// Keep <boot-screen></boot-screen> in the page.

(() => {
  "use strict";

  const MAX_WAIT_MS = 3000;
  const FADE_MS = 600;
  const HOLD_MS = 500;

  const BOOT_NAME = "JuiceBox";
  const LOGO_SRC = "images/favicon.png";
  const LOGO_WAIT_MS = 600;
  const START_PROMPT = "CLICK TO START";

  // Sound effects. Put your file paths here. An empty string disables
  // that sound.
  const SFX_CLICK_SRC = "audio/shine.wav";         // plays on the first click / keypress
  const SFX_EXPLOSION_SRC = "audio/shine.wav"; // plays when the logo explodes
  const SFX_SHINE_SRC = "audio/shine.wav";         // plays when the shine ripple starts
  const SFX_VOLUME = .1;                          // 0 to 1
  const SFX_EXPLOSION_AT_MS = 560;               // after the boom animation begins
  const SFX_SHINE_AT_MS = 3000;                  // after the boom animation begins

  // Text colors. Change these to restyle the title and its ripple.
  const WORD_COLOR = "#ec4899";   // resting color of the letters
  const RIPPLE_COLOR = "#ffffff"; // color the ripple flashes to
  const WORD_GLOW = "rgba(236,72,153,.6)";

  const FLASH_MS = 800;
  const NAME_AT_MS = 560;
  const SHINE_AT_MS = 3000;    // when the ripple starts
  const SHINE_MS = 800;        // total time for the ripple to cross all letters
  const SHINE_LETTER_MS = 400; // how long each single letter stays lit
  const SHOW_MS_AFTER_ANIM = 500;
  const SETTLE_MS = 250;

  // Delay between neighbouring letters so the whole ripple lasts SHINE_MS.
  const SHINE_STEP_MS =
    (SHINE_MS - SHINE_LETTER_MS) / Math.max(1, [...BOOT_NAME].length - 1);

  const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
  const isLocal = () => location.protocol === "file:";
  const shouldSkipBoot = () =>
    isLocal() &&
    window.CONFIG !== undefined &&
    window.CONFIG.SHOW_BOOTSCREEN_LOCALLY !== true;

  const randomBetween = (min, max) => min + Math.random() * (max - min);

  // Creates and preloads an audio element, or returns null if no path set.
  const loadSfx = src => {
    if (!src) return null;
    const audio = new Audio();
    audio.preload = "auto";
    audio.volume = SFX_VOLUME;
    audio.src = src;
    return audio;
  };

  // Plays from the start. Never throws: a missing file or a blocked
  // play() must not break the boot sequence.
  const playSfx = audio => {
    if (!audio) return;
    try {
      audio.currentTime = 0;
      const result = audio.play();
      if (result && typeof result.catch === "function") {
        result.catch(() => {});
      }
    } catch {
      /* ignore */
    }
  };

  class BootScreen extends HTMLElement {
    #animationDone;
    #removeStartListeners = () => {};
    #sfx = { click: null, explosion: null, shine: null };
    #sfxTimers = [];

    disconnectedCallback() {
      // Make sure listeners and timers never outlive the element.
      this.#removeStartListeners();
      this.#sfxTimers.forEach(clearTimeout);
      this.#sfxTimers = [];
    }

    connectedCallback() {
      if (this.shadowRoot) return;

      if (shouldSkipBoot()) {
        this.remove();
        return;
      }

      // Preload now so the sounds are ready by the time the user clicks.
      this.#sfx = {
        click: loadSfx(SFX_CLICK_SRC),
        explosion: loadSfx(SFX_EXPLOSION_SRC),
        shine: loadSfx(SFX_SHINE_SRC)
      };

      const particles = Array.from({ length: 22 }, (_, index) => {
        const angle = index / 22 * Math.PI * 2 + randomBetween(-0.15, 0.15);
        const radius = randomBetween(110, 240);
        const dx = Math.cos(angle) * radius;
        const dy = Math.sin(angle) * radius * 0.7;
        const size = randomBetween(5, 11);
        const color = index % 2 ? "#ff9bc4" : "#4ade80";

        return `<b style="
          --dx:${dx.toFixed(0)}px;
          --dy:${dy.toFixed(0)}px;
          --s:${size.toFixed(0)}px;
          --c:${color};
        "></b>`;
      }).join("");

      const letters = [...BOOT_NAME].map((character, index) =>
        `<span style="--i:${index}">${character === " " ? "&nbsp;" : character}</span>`
      ).join("");

      this.attachShadow({ mode: "open" }).innerHTML = `
        <style>
          :host {
            all: initial;
            position: fixed;
            inset: 0;
            z-index: 1000000;
            display: block;
            background: #000;
            opacity: 1;
            transition: opacity ${FADE_MS}ms ease;
          }

          :host(.hide) {
            opacity: 0;
            pointer-events: none;
          }

          * { box-sizing: border-box; }

          .screen {
            position: relative;
            width: 100%;
            height: 100%;
            overflow: hidden;
            display: flex;
            flex-direction: column;
            justify-content: center;
            align-items: center;
            gap: 20px;
            background: #000;
            color: #bbf7d0;
            font-family: ui-monospace, "Cascadia Mono", Consolas,
                         "Courier New", monospace;
            cursor: pointer;
          }

          /* Once started, the screen is no longer clickable. */
          .screen.started {
            cursor: default;
          }

          .stack {
            position: relative;
            display: grid;
            grid-template-columns: 1fr;
            place-items: center;
          }

          .stack > * { grid-area: 1 / 1; }

          .drop {
            position: relative;
            width: min(150px, 28vw);
            display: grid;
            place-items: center;
          }

          /* Button wrapper: idle pulse + keyboard focus target. The single
             logo image lives inside it and handles the boom animation.
             Clicks anywhere bubble up to .screen, so the button itself
             needs no handler. */
          .intro-icon {
            position: relative;
            z-index: 5;
            display: block;
            width: 100%;
            padding: 0;
            border: 0;
            background: transparent;
            cursor: inherit;
            outline: none;
            animation: introPulse 2s ease-in-out infinite;
          }

          @keyframes introPulse {
            0%, 100% { transform: scale(1); }
            50% { transform: scale(1.05); }
          }

          .logo {
            display: block;
            width: 100%;
            height: auto;
            opacity: 1;
            filter: drop-shadow(0 0 10px rgba(74,222,128,.4));
          }

          .intro-prompt {
            position: absolute;
            left: 50%;
            top: calc(50% + 125px);
            transform: translateX(-50%);
            color: #bbf7d0;
            font-size: 12px;
            font-weight: 800;
            letter-spacing: .16em;
            white-space: nowrap;
            text-shadow: 0 0 10px rgba(74,222,128,.5);
            pointer-events: none;
            transition: opacity 300ms ease;
          }

          .intro-prompt.hidden {
            opacity: 0;
          }

          .go .logo {
            animation: mzBoom 800ms both;
          }

          /* Starts at the idle look (scale 1, fully visible) so the
             handoff from the click state is seamless. */
          @keyframes mzBoom {
            0% {
              transform: scale(1);
              opacity: 1;
              filter: drop-shadow(0 0 10px rgba(74,222,128,.4));
            }
            20% {
              transform: scale(1);
              opacity: 1;
              filter: drop-shadow(0 0 1.5px #bbf7d0)
                      drop-shadow(0 0 0 #ff3b3b)
                      drop-shadow(0 0 0 #3b6bff)
                      drop-shadow(0 0 14px rgba(74,222,128,.5));
            }
            32% {
              transform: scale(1.06) rotate(-4deg);
              filter: drop-shadow(0 0 1.5px #bbf7d0)
                      drop-shadow(-2px 0 0 #ff3b3b)
                      drop-shadow(2px 0 0 #3b6bff)
                      drop-shadow(0 0 16px rgba(74,222,128,.55));
            }
            44% {
              transform: scale(1.12) rotate(4deg);
              filter: drop-shadow(0 0 1.5px #bbf7d0)
                      drop-shadow(-3px 0 0 #ff3b3b)
                      drop-shadow(3px 0 0 #3b6bff)
                      drop-shadow(0 0 18px rgba(74,222,128,.6));
            }
            56% {
              transform: scale(1.2) rotate(-5deg);
              filter: drop-shadow(0 0 1.5px #bbf7d0)
                      drop-shadow(-5px 0 0 #ff3b3b)
                      drop-shadow(5px 0 0 #3b6bff)
                      drop-shadow(0 0 22px rgba(74,222,128,.65));
            }
            70% {
              transform: scale(1.3) rotate(0);
              opacity: 1;
              filter: drop-shadow(0 0 1.5px #bbf7d0)
                      drop-shadow(-7px 0 0 #ff3b3b)
                      drop-shadow(7px 0 0 #3b6bff)
                      drop-shadow(0 0 28px rgba(74,222,128,.8));
            }
            82% {
              transform: scale(2.2);
              opacity: 0;
              filter: drop-shadow(0 0 1.5px #bbf7d0)
                      drop-shadow(-10px 0 0 #ff3b3b)
                      drop-shadow(10px 0 0 #3b6bff)
                      drop-shadow(0 0 40px rgba(74,222,128,.9));
            }
            100% { transform: scale(2.4); opacity: 0; }
          }

          .drop b {
            position: absolute;
            left: 50%;
            top: 50%;
            width: var(--s);
            height: var(--s);
            margin: calc(var(--s) / -2) 0 0 calc(var(--s) / -2);
            border-radius: 50%;
            background: var(--c);
            opacity: 0;
          }

          .go .drop b {
            animation: fly 900ms cubic-bezier(.1,.7,.3,1) 560ms forwards;
          }

          @keyframes fly {
            0% {
              opacity: 1;
              transform: translate(0,0) scale(1);
            }
            70% { opacity: 1; }
            100% {
              opacity: 0;
              transform: translate(var(--dx),var(--dy)) scale(.3);
            }
          }

          .word {
            position: relative;
            padding-left: .3em;
            color: ${WORD_COLOR};
            font-size: clamp(24px, 6vw, 34px);
            font-weight: 800;
            letter-spacing: .3em;
            white-space: nowrap;
            text-shadow: 0 0 12px ${WORD_GLOW};
          }

          .word span {
            display: inline-block;
            opacity: 0;
            text-shadow: 0 0 14px currentColor;
          }

          /* mzShine is listed last on purpose: when animations overlap on
             the same property, the later one wins. It has no fill-mode, so
             once it ends the letter falls back to mzRgb's final color. */
          .go .word span {
            animation:
              blurIn 400ms ease-out calc(${NAME_AT_MS}ms + var(--i) * 50ms) forwards,
              mzWave 1000ms ease-in-out calc(640ms + var(--i) * 90ms),
              mzRgb 1700ms linear calc(640ms + var(--i) * 90ms) both,
              mzShine ${SHINE_LETTER_MS}ms ease-in-out
                calc(${SHINE_AT_MS}ms + var(--i) * ${SHINE_STEP_MS.toFixed(1)}ms);
          }

          @keyframes blurIn {
            from { opacity: 0; filter: blur(8px); transform: translateY(10px); }
            to   { opacity: 1; filter: blur(0); transform: translateY(0); }
          }

          @keyframes mzWave {
            0%, 100% { transform: translateY(0); }
            40% { transform: translateY(-16px); }
          }

          @keyframes mzRgb {
            0%   { color: #ff3b3b; }
            16%  { color: #3bff6b; }
            33%  { color: #3b6bff; }
            50%  { color: #ff3b3b; }
            66%  { color: #3bff6b; }
            83%  { color: #3b6bff; }
            100% { color: ${WORD_COLOR}; }
          }

          /* Ripple: each letter flashes to the ripple color and returns.
             The glow follows because text-shadow uses currentColor. */
          @keyframes mzShine {
            0%, 100% { color: ${WORD_COLOR}; }
            50%      { color: ${RIPPLE_COLOR}; }
          }

          @media (prefers-reduced-motion: reduce) {
            .intro-icon { animation: none; }
            .go .logo,
            .go .drop b,
            .go .word span {
              animation-duration: 1ms !important;
              animation-delay: 0ms !important;
            }
          }
        </style>

        <div class="screen" id="screen">
          <div class="stack">
            <div class="drop">
              ${particles}

              <button class="intro-icon" id="introIcon"
                      type="button" aria-label="Start JuiceBox">
                <img class="logo" id="logo"
                     src="${LOGO_SRC}" alt="" draggable="false">
              </button>
            </div>

            <div class="word">${letters}</div>
          </div>

          <div class="intro-prompt" id="introPrompt">
            ${START_PROMPT}
          </div>
        </div>
      `;

      document.documentElement.style.overflow = "hidden";

      const screen = this.shadowRoot.getElementById("screen");
      const introIcon = this.shadowRoot.getElementById("introIcon");
      const introPrompt = this.shadowRoot.getElementById("introPrompt");

      this.#animationDone = new Promise(resolve => {
        let started = false;

        const onKeyDown = event => {
          if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) {
            return;
          }
          const isStartKey =
            event.key === " " || event.key === "Spacebar" ||
            event.key === "Enter";
          if (!isStartKey) return;

          event.preventDefault(); // stop Space from scrolling the page
          start();
        };

        this.#removeStartListeners = () => {
          screen.removeEventListener("click", start);
          document.removeEventListener("keydown", onKeyDown, true);
        };

        const start = async () => {
          if (started) return;
          started = true;
          this.#removeStartListeners();

          // First user gesture: play the click sound right away.
          playSfx(this.#sfx.click);

          screen.classList.add("started");
          introIcon.disabled = true;
          introPrompt.classList.add("hidden");

          // Smoothly settle the idle pulse back to scale(1) so the
          // boom animation starts from a clean state.
          const current = getComputedStyle(introIcon).transform;
          introIcon.style.animation = "none";
          introIcon.style.transform = current === "none" ? "scale(1)" : current;
          void introIcon.offsetWidth; // force reflow
          introIcon.style.transition = `transform ${SETTLE_MS}ms ease`;
          introIcon.style.transform = "scale(1)";

          await sleep(SETTLE_MS);

          this.#startAnimation().then(resolve);
        };

        // Click anywhere on the boot screen (the button's clicks bubble
        // up here too) or press Space / Enter anywhere on the page.
        screen.addEventListener("click", start);
        document.addEventListener("keydown", onKeyDown, true);
      });

      this.#run().catch(error => {
        console.error("boot-screen failed:", error);
        document.documentElement.style.overflow = "";
        this.remove();
      });
    }

    async #run() {
      const loaded = this.#trackLoading();

      await this.#waitForConfig();
      if (shouldSkipBoot()) {
        this.#removeStartListeners();
        document.documentElement.style.overflow = "";
        this.remove();
        return;
      }

      // Wait for the user to start the animation (click or key).
      await this.#animationDone;

      await sleep(SHOW_MS_AFTER_ANIM);
      await loaded;

      this.classList.add("hide");
      document.documentElement.style.overflow = "";
      await sleep(FADE_MS + 50);
      this.remove();
    }

    async #startAnimation() {
      const screen = this.shadowRoot.getElementById("screen");
      const img = this.shadowRoot.getElementById("logo");

      img.addEventListener("error", () => {
        img.style.display = "none";
      });

      if (!img.complete) {
        await Promise.race([
          new Promise(resolve => {
            img.addEventListener("load", resolve, { once: true });
            img.addEventListener("error", resolve, { once: true });
          }),
          sleep(LOGO_WAIT_MS)
        ]);
      }

      screen.classList.add("go");

      // Sound cues are timed from the moment the animations begin.
      this.#sfxTimers.push(
        setTimeout(() => playSfx(this.#sfx.explosion), SFX_EXPLOSION_AT_MS),
        setTimeout(() => playSfx(this.#sfx.shine), SFX_SHINE_AT_MS)
      );

      // Wait until the last letter's shine has finished.
      await sleep(SHINE_AT_MS + SHINE_MS);
    }

    #waitForConfig() {
      if (window.CONFIG || document.readyState === "complete") {
        return Promise.resolve();
      }

      return new Promise(resolve => {
        document.addEventListener("DOMContentLoaded", resolve, { once: true });
        window.addEventListener("load", resolve, { once: true });
      });
    }

    #trackLoading() {
      const windowLoaded = document.readyState === "complete"
        ? Promise.resolve()
        : new Promise(resolve =>
            window.addEventListener("load", resolve, { once: true })
          );

      const fontsLoaded = document.fonts?.ready ?? Promise.resolve();

      const siteReady = new Promise(resolve =>
        window.addEventListener("site-ready", resolve, { once: true })
      );

      const tracked = [windowLoaded, fontsLoaded, siteReady];
      const timeout = new Promise(resolve => setTimeout(resolve, MAX_WAIT_MS));

      return Promise.race([Promise.all(tracked), timeout]);
    }
  }

  if (!customElements.get("boot-screen")) {
    customElements.define("boot-screen", BootScreen);
  }
})();