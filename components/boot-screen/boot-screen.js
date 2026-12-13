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

  // Loading state. Until the site reports it is ready, the prompt area shows a
  // status line and a progress bar. "CLICK TO START" replaces them only once
  // everything (including the game posters) has loaded, and the screen
  // cannot be started before that.
  const BOOT_STATUS_TEXT = "BOOTING UP...";  // shown until the site reports its own status
  const OK_TEXT = "OK";           // appended to a finished step, like a boot log
  const OK_COLOR = "#4ade80";
  const LOAD_TIMEOUT_MS = 15000;  // safety net: if the site never reports ready, allow starting after this long
  const READY_DELAY_MS = 600;     // the last step shows OK and the bar holds at 100% this long before CLICK TO START appears
  const BAR_WIDTH_PX = 180;
  const BAR_HEIGHT_PX = 4;
  const BAR_COLOR = "#4ade80";
  const BAR_TRACK_COLOR = "rgba(187,247,208,.15)";

  // Every boot-log line is shown from the very start, dimmed until it is
  // reached. Incoming "site-status" text is matched against these entries
  // (case-insensitively, ignoring a trailing "..."), so keep this list in
  // sync with the texts the site reports via ReportBoot().
  const BOOT_STEPS = ["BOOTING UP", "LOADING GAME DATA"];
  // Minimum time each step's spinner stays visible before it can flip to OK,
  // even if the site reports that step done sooner. Same order as BOOT_STEPS.
  const STEP_MIN_ACTIVE_MS = [400, 500];

  // Credit line under the title. It is not animated: it simply appears
  // (no fade, no motion) STUDIO_AT_MS after the explosion starts.
  const STUDIO_NAME = "Frogjuice Studio";
  const STUDIO_AT_MS = 700;        // after the boom animation begins (the logo is gone by ~650)
  const STUDIO_OFFSET_PX = 40;     // distance below the screen's center, i.e. just under the title
  const STUDIO_COLOR = "#ec4899";  // text color
  const STUDIO_SIZE_PX = 12;       // font size
  // The title's shine also sweeps across the credit, as if a light source sat
  // above the title. The credit is lit this many ms after the matching spot
  // of the title, which tilts the wavefront (the light "falls" onto it).
  // Larger = steeper slant. Negative = slants the other way. 0 = straight down.
  const STUDIO_SHINE_LAG_MS = 160;
  const STUDIO_SHINE_GLOW_PX = 10; // glow around a letter at the brightest point (0 = none)

  // Sun glint where the shine starts: a small bright spot with four rays
  // that flares up, twinkles and fades right before the ripple leaves it.
  const SUN_SIZE_PX = 56;     // overall size of the glint (0 disables it)
  const SUN_MS = 800;         // how long the glint lasts
  const SUN_LEAD_MS = 150;    // how long before the ripple starts it begins to flare
  const SUN_X_PCT = 0;        // position inside the title box: 0 = left edge, 100 = right edge
  const SUN_Y_PCT = 0;        // 0 = top edge of the title, 100 = bottom edge
  const SUN_CORE = "255,255,255";   // core / ray color (r,g,b)
  const SUN_HALO = "236,72,153";    // soft halo color (r,g,b)

  // Idle screen: the logo hovers up and down, with bubbles rising inside
  // the icon's area (they float together with the logo).
  const FLOAT_PX = 12;          // how far the logo travels up (px)
  const FLOAT_MS = 3200;        // one full up-and-down cycle
  const FLOAT_TILT_DEG = 1.5;   // slight rocking while it floats (0 = none)
  const BUBBLE_COUNT = 14;      // 0 disables the bubbles
  const BUBBLE_MIN_PX = 4;      // smallest bubble diameter
  const BUBBLE_MAX_PX = 12;     // largest bubble diameter
  const BUBBLE_MIN_MS = 2600;   // fastest rise time
  const BUBBLE_MAX_MS = 4800;   // slowest rise time
  const BUBBLE_SPREAD = 0.7;    // 0 to 1: how much of the icon's width they use
  const BUBBLE_IN_FRONT = true; // true = drawn over the logo, false = behind it
  const BUBBLE_RGB = "255,155,196";      // bubble color (pink)
  const BUBBLE_GLOW_RGB = "236,72,153";  // bubble glow color (deeper pink)

  // Sound effects. An empty src disables that sound.
  //   volume: 0 to 1
  //   pitch:  semitones (0 = original, +12 = one octave up, -12 = one octave down)
  //   speed:  playback speed multiplier (1 = original, 2 = twice as fast)
  // Note: browsers change pitch by resampling, so pitch and speed are coupled.
  // The effective playback rate is speed * 2^(pitch / 12).
  const SFX = {
    click:     { src: "audio/click.wav",    volume: 0.2,  pitch: -1,   speed: .8 }, // first click / keypress
    explosion: { src: "audio/splash.wav",   volume: 0.1,  pitch: -2,   speed: .8 }, // logo explodes
    shine:     { src: "audio/shine.wav",    volume: 0.1,  pitch: -2,  speed: .8 }  // shine ripple starts
  };
  const SFX_PRELOAD_MAX_WAIT_MS = 1500; // on click, wait at most this long for sounds to finish loading
  const SFX_EXPLOSION_AT_MS = 560;  // after the boom animation begins
  const SFX_SHINE_AT_MS = 3600;     // after the boom animation begins

  // Text colors. Change these to restyle the title and its ripple.
  const WORD_COLOR = "#ec4899";   // resting color of the letters
  const RIPPLE_COLOR = "#ffffff"; // color the ripple flashes to
  const WORD_GLOW = "rgba(236,72,153,.6)";


  const FLASH_MS = 800;
  const NAME_AT_MS = 560;
  const SHINE_AT_MS = 3400;    // when the ripple starts
  const SHINE_MS = 1100;       // total time for the ripple to cross all letters (bigger = slower)
  const SHINE_LETTER_MS = 500; // how long each letter runs its color cycle (bigger = wider band)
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

  // ---- Sound engine -------------------------------------------------------
  // Sounds are fetched and fully decoded into memory up front (Web Audio),
  // so playback is instant and nothing streams during the animation.
  // If that is not possible (e.g. the page is opened from file://, where
  // fetch() is blocked), each sound falls back to a preloaded <audio> tag.
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  let audioCtx = null;
  const bufferCache = new Map(); // src -> Promise<AudioBuffer | null>

  const getAudioCtx = () => {
    if (audioCtx) return audioCtx;
    if (!AudioContextClass) return null;
    try {
      audioCtx = new AudioContextClass();
    } catch {
      audioCtx = null;
    }
    return audioCtx;
  };

  // Browsers keep the context suspended until a user gesture.
  const resumeAudio = () => {
    try {
      if (audioCtx && audioCtx.state === "suspended") {
        audioCtx.resume().catch(() => {});
      }
    } catch {
      /* ignore */
    }
  };

  // Downloads and decodes a file once, even if several sounds share it.
  // Resolves to null on any failure instead of rejecting.
  const fetchBuffer = src => {
    if (!bufferCache.has(src)) {
      const ctx = getAudioCtx();
      const promise = !ctx
        ? Promise.resolve(null)
        : fetch(src)
            .then(response => {
              if (!response.ok) throw new Error(`HTTP ${response.status}`);
              return response.arrayBuffer();
            })
            .then(data => new Promise((resolve, reject) =>
              ctx.decodeAudioData(data, resolve, reject)
            ))
            .catch(() => null);
      bufferCache.set(src, promise);
    }
    return bufferCache.get(src);
  };

  // Fallback: an <audio> element that resolves once it can play through.
  const loadAudioElement = (cfg, sfx) => new Promise(resolve => {
    const audio = new Audio();
    audio.preload = "auto";
    // Required so changing the rate actually shifts the pitch.
    audio.preservesPitch = false;
    audio.mozPreservesPitch = false;
    audio.webkitPreservesPitch = false;
    audio.addEventListener("canplaythrough", resolve, { once: true });
    audio.addEventListener("error", resolve, { once: true });
    audio.src = cfg.src;
    audio.load();
    sfx.audio = audio;
  });

  // Starts preloading one sound. Returns null if no src is set, otherwise
  // an object whose `ready` promise resolves when the sound is loaded
  // (it never rejects).
  const loadSfx = cfg => {
    if (!cfg || !cfg.src) return null;
    const sfx = { cfg, buffer: null, audio: null, ready: null };
    sfx.ready = fetchBuffer(cfg.src).then(buffer => {
      if (buffer) {
        sfx.buffer = buffer;
        return;
      }
      return loadAudioElement(cfg, sfx);
    });
    return sfx;
  };

  // Plays from the start. Never throws: a missing file or a blocked
  // play() must not break the boot sequence.
  const playSfx = sfx => {
    if (!sfx) return;
    const { cfg } = sfx;
    try {
      const volume = Math.min(1, Math.max(0, cfg.volume));
      const rate = Math.min(
        16,
        Math.max(0.0625, cfg.speed * Math.pow(2, cfg.pitch / 12))
      );

      if (sfx.buffer && audioCtx) {
        resumeAudio();
        const source = audioCtx.createBufferSource();
        const gain = audioCtx.createGain();
        source.buffer = sfx.buffer;
        source.playbackRate.value = rate;
        gain.gain.value = volume;
        source.connect(gain);
        gain.connect(audioCtx.destination);
        source.start(0);
      } else if (sfx.audio) {
        sfx.audio.volume = volume;
        sfx.audio.playbackRate = rate;
        sfx.audio.currentTime = 0;
        const result = sfx.audio.play();
        if (result && typeof result.catch === "function") {
          result.catch(() => {});
        }
      }
    } catch {
      /* ignore */
    }
  };

  class BootScreen extends HTMLElement {
    #animationDone;
    #removeStartListeners = () => {};
    #sfx = { click: null, explosion: null, shine: null };
    #sfxReady = Promise.resolve();
    #sfxTimers = [];
    #ready = false; // true once the site has loaded and the screen may be started
    #removeStatusListener = () => {};

    disconnectedCallback() {
      // Make sure listeners and timers never outlive the element.
      this.#removeStartListeners();
      this.#removeStatusListener();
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
        click: loadSfx(SFX.click),
        explosion: loadSfx(SFX.explosion),
        shine: loadSfx(SFX.shine)
      };
      this.#sfxReady = Promise.all(
        Object.values(this.#sfx).filter(Boolean).map(sfx => sfx.ready)
      );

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

      // Idle bubbles. Negative delays mean the stream is already flowing
      // the moment the screen appears instead of starting empty.
      const bubbles = Array.from({ length: BUBBLE_COUNT }, (_, index) => {
        const duration = randomBetween(BUBBLE_MIN_MS, BUBBLE_MAX_MS);
        const x = 50 + randomBetween(-50, 50) * BUBBLE_SPREAD;
        const size = randomBetween(BUBBLE_MIN_PX, BUBBLE_MAX_PX);
        const sway = randomBetween(-14, 14);
        const delay = -(index / BUBBLE_COUNT) * duration - randomBetween(0, 600);

        return `<i style="
          --x:${x.toFixed(1)}%;
          --bs:${size.toFixed(1)}px;
          --sway:${sway.toFixed(0)}px;
          --bd:${duration.toFixed(0)}ms;
          --bdelay:${delay.toFixed(0)}ms;
        "></i>`;
      }).join("");

      // Studio credit letters. Each one gets the same shine as the title,
      // timed by its horizontal position along the text (first letter =
      // start of the sweep, last letter = end) plus STUDIO_SHINE_LAG_MS.
      const studioLetters = [...STUDIO_NAME].map((character, index, all) => {
        const progress = all.length > 1 ? index / (all.length - 1) : 0;
        const delay = SHINE_AT_MS +
          progress * (SHINE_MS - SHINE_LETTER_MS) +
          STUDIO_SHINE_LAG_MS;

        return `<span style="--sd:${Math.max(0, delay).toFixed(0)}ms">${
          character === " " ? "&nbsp;" : character
        }</span>`;
      }).join("");

      const letters = [...BOOT_NAME].map((character, index) =>
        `<span style="--i:${index}">${character === " " ? "&nbsp;" : character}</span>`
      ).join("");

      // Boot-log lines: every expected step is rendered right away, dimmed,
      // so the full checklist is visible from the start, "..." and all. JS
      // below only toggles a small spinner (while a step is active) or OK
      // (once it's done) in the slot after the dots.
      const bootLogLines = BOOT_STEPS.map((text, index) => `
        <div class="log-line pending" data-step="${index}">
          <span class="log-text">${text}</span><span class="log-dots"> ...</span>&nbsp;<span class="log-state" id="state-${index}"></span>
        </div>
      `).join("");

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
            cursor: default;
          }

          /* Only clickable once loading has finished. */
          .screen.ready {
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

          /* Bubbles live inside the icon button, covering exactly the icon's
             box, so they stay where the logo is and float along with it.
             Each one rises from the bottom edge to the top edge. */
          .bubbles {
            position: absolute;
            inset: 0;
            display: block;
            z-index: ${BUBBLE_IN_FRONT ? 2 : -1};
            pointer-events: none;
            transition: opacity 250ms ease;
          }

          .bubbles i {
            position: absolute;
            left: var(--x);
            top: 100%;
            width: var(--bs);
            height: var(--bs);
            margin-left: calc(var(--bs) / -2);
            border-radius: 50%;
            border: 1px solid rgba(${BUBBLE_RGB},.6);
            background:
              radial-gradient(circle at 30% 28%,
                rgba(255,255,255,.6) 0,
                rgba(255,255,255,0) 35%),
              radial-gradient(circle at 50% 50%,
                rgba(${BUBBLE_RGB},.08) 55%,
                rgba(${BUBBLE_RGB},.32) 100%);
            box-shadow: 0 0 8px rgba(${BUBBLE_GLOW_RGB},.35);
            opacity: 0;
            animation: bubbleRise var(--bd) linear var(--bdelay) infinite;
          }

          /* Born at the icon's bottom edge, drift up with a gentle sideways
             wobble, and fade out at the top edge. */
          @keyframes bubbleRise {
            0% {
              opacity: 0;
              top: 100%;
              transform: translate(0, 0) scale(.5);
            }
            15% { opacity: .9; }
            50% {
              transform: translate(var(--sway), 0) scale(.85);
            }
            80% { opacity: .7; }
            100% {
              opacity: 0;
              top: -5%;
              transform: translate(calc(var(--sway) * -.5), 0) scale(1);
            }
          }

          /* The bubbles stop as soon as the logo is clicked. */
          .screen.started .bubbles {
            opacity: 0;
          }

          /* Button wrapper: idle float + keyboard focus target. The single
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
            animation: introFloat ${FLOAT_MS}ms ease-in-out infinite;
          }

          @keyframes introFloat {
            0%, 100% { transform: translateY(0) rotate(${-FLOAT_TILT_DEG}deg); }
            50%      { transform: translateY(${-FLOAT_PX}px) rotate(${FLOAT_TILT_DEG}deg); }
          }

          .logo {
            display: block;
            width: 100%;
            height: auto;
            opacity: 1;
            filter: drop-shadow(0 0 10px rgba(74,222,128,.4));
          }

          /* Static credit: no animation, no transition. Hidden until the
             .credit class is added, then it is simply there. */
          .studio {
            visibility: hidden;
            position: absolute;
            left: 50%;
            top: calc(50% + ${STUDIO_OFFSET_PX}px);
            transform: translateX(-50%);
            color: ${STUDIO_COLOR};
            font-size: ${STUDIO_SIZE_PX}px;
            font-weight: 800;
            letter-spacing: .3em;
            padding-left: .3em;
            white-space: nowrap;
            pointer-events: none;
            user-select: none;
          }

          .screen.credit .studio {
            visibility: visible;
          }

          /* Sun glint at the origin of the shine: a bright core, a soft halo
             and two thin crossed rays that make a four-point star. It is
             centered on the SUN_X_PCT / SUN_Y_PCT point of the title. */
          .sun {
            position: absolute;
            left: ${SUN_X_PCT}%;
            top: ${SUN_Y_PCT}%;
            width: ${SUN_SIZE_PX}px;
            height: ${SUN_SIZE_PX}px;
            display: ${SUN_SIZE_PX > 0 ? "block" : "none"};
            pointer-events: none;
            opacity: 0;
            transform: translate(-50%, -50%) scale(.2);
            background:
              radial-gradient(circle,
                rgba(${SUN_CORE},1) 0,
                rgba(${SUN_CORE},.9) 7%,
                rgba(${SUN_HALO},.45) 22%,
                rgba(${SUN_HALO},0) 55%),
              linear-gradient(90deg,
                rgba(${SUN_CORE},0) 0,
                rgba(${SUN_CORE},.95) 50%,
                rgba(${SUN_CORE},0) 100%) center / 100% 2px no-repeat,
              linear-gradient(180deg,
                rgba(${SUN_CORE},0) 0,
                rgba(${SUN_CORE},.95) 50%,
                rgba(${SUN_CORE},0) 100%) center / 2px 100% no-repeat;
            filter: drop-shadow(0 0 6px rgba(${SUN_CORE},.8));
          }

          .go .sun {
            animation: sunFlare ${SUN_MS}ms ease-out
              ${Math.max(0, SHINE_AT_MS - SUN_LEAD_MS)}ms both;
          }

          @keyframes sunFlare {
            0%   { opacity: 0;  transform: translate(-50%, -50%) scale(.2) rotate(0deg); }
            30%  { opacity: 1;  transform: translate(-50%, -50%) scale(1) rotate(20deg); }
            60%  { opacity: .85; transform: translate(-50%, -50%) scale(.75) rotate(45deg); }
            100% { opacity: 0;  transform: translate(-50%, -50%) scale(.3) rotate(70deg); }
          }

          /* The title's shine reaches the credit a moment later, so the
             wavefront looks slanted, like light coming from above. */
          .studio span {
            display: inline-block;
          }

          .go .studio span {
            animation: mzStudioShine ${SHINE_LETTER_MS}ms ease-in-out var(--sd);
          }

          @keyframes mzStudioShine {
            0%, 100% {
              color: ${STUDIO_COLOR};
              text-shadow: 0 0 0 transparent;
            }
            50% {
              color: ${RIPPLE_COLOR};
              text-shadow: 0 0 ${STUDIO_SHINE_GLOW_PX}px currentColor;
            }
          }

          /* The loading status and the CLICK TO START prompt share one spot.
             They sit on top of each other and swap when loading is done. */
          .intro-area {
            position: absolute;
            left: 50%;
            top: calc(50% + 125px);
            transform: translateX(-50%);
            display: grid;
            place-items: start center;
            pointer-events: none;
          }

          .intro-area > * { grid-area: 1 / 1; }

          .loader,
          .intro-prompt {
            color: #bbf7d0;
            font-size: 12px;
            font-weight: 800;
            letter-spacing: .16em;
            white-space: nowrap;
            text-shadow: 0 0 10px rgba(74,222,128,.5);
            transition: opacity 300ms ease;
          }

          .loader {
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 10px;
          }

          /* Boot log: every step is rendered up front (see the markup),
             dots included, dimmed until it is reached, so the whole
             checklist is visible from the start. Only the little slot after
             the dots changes: empty while pending, a spinning ring while
             active, a static OK once the step is done. */
          .log {
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 6px;
          }

          .log-line {
            opacity: .35;
            transition: opacity 300ms ease;
          }

          .log-line.active,
          .log-line.done {
            opacity: 1;
          }

          .log-state {
            display: inline-block;
            /* Fixed width, not min-width: it must stay the same size whether
               it's empty, holding the spinner, or holding "OK" so the line
               never shifts when a step finishes. */
            width: 2em;
            text-align: left;
            vertical-align: middle;
          }

          .log-line.done .log-state {
            color: ${OK_COLOR};
          }

          /* Tiny spinning ring shown in the state slot while a step is active. */
          .spinner {
            display: inline-block;
            width: .8em;
            height: .8em;
            vertical-align: middle;
            border: 2px solid rgba(187,247,208,.25);
            border-top-color: #bbf7d0;
            border-radius: 50%;
            animation: spin 700ms linear infinite;
          }

          @keyframes spin {
            to { transform: rotate(360deg); }
          }

          .bar {
            width: ${BAR_WIDTH_PX}px;
            height: ${BAR_HEIGHT_PX}px;
            border-radius: ${BAR_HEIGHT_PX}px;
            background: ${BAR_TRACK_COLOR};
            overflow: hidden;
          }

          .bar i {
            display: block;
            width: 0;
            height: 100%;
            border-radius: inherit;
            background: ${BAR_COLOR};
            box-shadow: 0 0 8px ${BAR_COLOR};
            transition: width 650ms ease-in-out;
          }

          .intro-prompt {
            opacity: 0;
          }

          .screen.ready .loader {
            opacity: 0;
          }

          .screen.ready .intro-prompt {
            opacity: 1;
          }

          .screen.ready .intro-prompt.hidden,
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
            .bar i { transition: none; }
            .bubbles { display: none; }
            .spinner { animation: none; }
            .go .logo,
            .go .drop b,
            .go .word span,
            .go .studio span,
            .go .sun {
              animation-duration: 1ms !important;
              animation-delay: 0ms !important;
            }
          }
        </style>

        <div class="screen" id="screen">
          <div class="studio" aria-label="${STUDIO_NAME}">${studioLetters}</div>

          <div class="stack">
            <div class="drop">
              ${particles}

              <button class="intro-icon" id="introIcon"
                      type="button" aria-label="Start JuiceBox">
                <img class="logo" id="logo"
                     src="${LOGO_SRC}" alt="" draggable="false">
                <span class="bubbles" aria-hidden="true">${bubbles}</span>
              </button>
            </div>

            <div class="word">${letters}<i class="sun" aria-hidden="true"></i></div>
          </div>

          <div class="intro-area">
            <div class="loader" id="loader">
              <div class="bar" id="bar" role="progressbar"
                   aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
                <i id="barFill"></i>
              </div>
              <div class="log" id="log">${bootLogLines}</div>
            </div>

            <div class="intro-prompt" id="introPrompt">
              ${START_PROMPT}
            </div>
          </div>
        </div>
      `;

      document.documentElement.style.overflow = "hidden";

      const screen = this.shadowRoot.getElementById("screen");
      const introIcon = this.shadowRoot.getElementById("introIcon");
      const introPrompt = this.shadowRoot.getElementById("introPrompt");

      // ---- Loading status ----------------------------------------------
      // The site (your games script) reports progress with a "site-status"
      // event: { detail: { text, progress } }. "site-ready" means everything
      // is loaded. Until then the screen shows the status and bar and
      // refuses to start.
      //
      // All BOOT_STEPS lines are already in the markup (dimmed) by the time
      // this runs, so the full checklist is visible immediately. The bar
      // ignores the site's raw progress number and instead splits 100% into
      // one equal share per step (2 steps right now -> 50% each): as soon as
      // a step becomes active the bar lerps up to that step's share, and it
      // only moves on to the next share once that step's line shows OK.
      const log = this.shadowRoot.getElementById("log");
      const bar = this.shadowRoot.getElementById("bar");
      const barFill = this.shadowRoot.getElementById("barFill");
      const STEP_SHARE_PCT = 100 / BOOT_STEPS.length;

      let barPainted = false; // true once the bar's initial 0% has actually been painted

      const setBarTo = percent => {
        const apply = () => {
          barFill.style.width = `${percent.toFixed(1)}%`;
          bar.setAttribute("aria-valuenow", String(Math.round(percent)));
        };

        if (barPainted) {
          apply();
          return;
        }

        // This first call happens synchronously while building the shadow
        // DOM, before the browser has painted anything. Setting the width
        // right now would skip straight to the target with no visible lerp
        // from 0%, since there's no earlier painted frame to transition
        // from. Two rAFs guarantee a paint of the 0% starting state first.
        barPainted = true;
        requestAnimationFrame(() => requestAnimationFrame(apply));
      };

      // Normalizes an incoming status line so it can be matched against
      // BOOT_STEPS regardless of trailing dots or casing ("Loading game
      // data..." -> "LOADING GAME DATA").
      const normalize = text => text.toUpperCase().replace(/\.+\s*$/, "").trim();

      const stepStates = BOOT_STEPS.map((_, index) =>
        this.shadowRoot.getElementById(`state-${index}`)
      );
      const stepActivatedAt = new Array(BOOT_STEPS.length).fill(0);
      let activeStep = -1;

      // Resolves once `index`'s spinner has been showing for at least its
      // STEP_MIN_ACTIVE_MS, even if the step was already finished sooner.
      const waitOutMinimum = index => {
        const min = STEP_MIN_ACTIVE_MS[index] ?? 0;
        const remaining = min - (Date.now() - stepActivatedAt[index]);
        return remaining > 0 ? sleep(remaining) : Promise.resolve();
      };

      // Marks every step up to (and including) `upTo` as done, in order,
      // waiting out each one's minimum spinner time first. The spinner in
      // its state slot is then replaced with a static OK.
      const finishStepsUpTo = async upTo => {
        for (let index = 0; index <= upTo && index < BOOT_STEPS.length; index++) {
          const line = log.querySelector(`.log-line[data-step="${index}"]`);
          if (!line || line.classList.contains("done")) continue;
          await waitOutMinimum(index);
          line.classList.remove("pending", "active");
          line.classList.add("done");
          if (stepStates[index]) stepStates[index].textContent = OK_TEXT;
        }
      };

      // Makes `index` the active (in-progress) step: its "..." lights up, a
      // small spinner appears after it, and the bar lerps up to this step's
      // share of the total (the CSS width transition does the easing).
      const activateStep = index => {
        if (index < 0 || index >= BOOT_STEPS.length || index === activeStep) return;
        activeStep = index;
        stepActivatedAt[index] = Date.now();

        const line = log.querySelector(`.log-line[data-step="${index}"]`);
        if (line) {
          line.classList.remove("pending", "done");
          line.classList.add("active");
        }

        const state = stepStates[index];
        if (state) state.innerHTML = '<i class="spinner" aria-hidden="true"></i>';

        setBarTo((index + 1) * STEP_SHARE_PCT);
      };

      // Light up the first step right away so its spinner is already
      // turning — and the bar already easing toward its share — the moment
      // the screen appears.
      activateStep(0);

      const setStatus = text => {
        if (typeof text === "string" && text) {
          const stepIndex = BOOT_STEPS.indexOf(normalize(text));
          if (stepIndex !== -1 && stepIndex > activeStep) {
            finishStepsUpTo(stepIndex - 1).then(() => activateStep(stepIndex));
          }
        }
      };

      const onStatus = event => {
        setStatus(event.detail?.text);
      };
      window.addEventListener("site-status", onStatus);
      this.#removeStatusListener = () =>
        window.removeEventListener("site-status", onStatus);

      setStatus(BOOT_STATUS_TEXT);
      // In case the site reported before this screen existed.
      if (window.__bootStatus) {
        setStatus(window.__bootStatus.text);
      }

      // Ready = the site says so, or the safety timeout runs out.
      const siteReady = window.__siteReady === true
        ? Promise.resolve()
        : new Promise(resolve => {
            window.addEventListener("site-ready", resolve, { once: true });
            setTimeout(resolve, LOAD_TIMEOUT_MS);
          });

      siteReady.then(async () => {
        this.#removeStatusListener();
        await finishStepsUpTo(BOOT_STEPS.length - 1); // every remaining step is done
        await sleep(READY_DELAY_MS);
        this.#ready = true;
        screen.classList.add("ready");
      });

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
          if (started || !this.#ready) return;
          started = true;
          this.#removeStartListeners();

          // First user gesture: unlock audio, then make sure the sounds have
          // finished loading (usually instant, capped so a slow connection
          // can never stall the intro) before playing the click sound.
          resumeAudio();
          await Promise.race([
            this.#sfxReady,
            sleep(SFX_PRELOAD_MAX_WAIT_MS)
          ]);
          playSfx(this.#sfx.click);

          screen.classList.add("started");
          introIcon.disabled = true;
          introPrompt.classList.add("hidden");

          // Smoothly settle the idle float back to its resting position
          // (scale 1, no offset, no tilt) so the boom animation starts
          // from a clean state.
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

      // Sound cues and the studio credit are timed from the moment the
      // animations begin. (The credit just switches on; nothing animates.)
      this.#sfxTimers.push(
        setTimeout(() => screen.classList.add("credit"), STUDIO_AT_MS),
        setTimeout(() => playSfx(this.#sfx.explosion), SFX_EXPLOSION_AT_MS),
        setTimeout(() => playSfx(this.#sfx.shine), SFX_SHINE_AT_MS)
      );

      // Wait until the last letter's shine (title and credit) has finished.
      await sleep(SHINE_AT_MS + SHINE_MS + Math.max(0, STUDIO_SHINE_LAG_MS));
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