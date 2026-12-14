import { DevFlags, SubscribeToFlags } from "./dev-flags.js";
import { DevCommands } from "./dev-commands.js";

class DevConsole extends HTMLElement {
    constructor() {
        super();

        this.attachShadow({ mode: "open" });

        // ==========================================
        // CONFIGURATION
        // ==========================================

        this.Config = {
            Title: "FROGJUICE DEV CONSOLE",
            MaxHistory: 50,
            MaxSuggestions: 6
        };

        // ==========================================
        // STATE
        // ==========================================

        this.IsOpen = false;
        this.IsFlagsPanelOpen = true;
        this.Commands = [];
        this.History = [];
        this.HistoryIndex = -1;
        this.SelectedSuggestion = 0;

        // ==========================================
        // INITIALIZE
        // ==========================================

        this.Render();
        this.CacheElements();
        this.RegisterEvents();
        this.RegisterCommands();

        this.UpdateDevStatus();

        this.RenderFlagsPanel();
        this.UpdateFlagsPanelVisibility();

        this.UnsubscribeFlags = SubscribeToFlags(() => {
            this.UpdateDevStatus();
            this.RenderFlagsPanel();
        });
    }

    // ==============================================
    // CLEANUP
    // ==============================================

    disconnectedCallback() {
        this.UnsubscribeFlags?.();
    }

    // ==============================================
    // HTML & CSS
    // ==============================================

    Render() {
        this.shadowRoot.innerHTML = `
            <style>
                :host {
                    position: fixed;
                    inset: 0;
                    z-index: 99999999;
                    pointer-events: none;
                    font-family: monospace;
                    color: #eee;
                }

                * {
                    box-sizing: border-box;
                }

                /* FLAGS PANEL */

                .flags-panel {
                    display: flex;
                    flex-direction: column;

                    position: absolute;
                    bottom: 0;
                    right: calc(75% + 12px);

                    width: 180px;
                    height: 40vh;
                    min-height: 220px;
                    max-height: 450px;

                    padding: 18px 16px;

                    background: rgba(12, 12, 16, 0.97);
                    border: 1px solid rgba(236, 72, 153, 0.5);
                    border-bottom: none;
                    border-radius: 12px 12px 0 0;

                    box-shadow: 0 -8px 35px rgba(0, 0, 0, 0.4);

                    transform: translate(0, 100%);
                    opacity: 0;

                    pointer-events: none;

                    transition:
                        transform 0.35s cubic-bezier(0.2, 0.8, 0.2, 1),
                        opacity 0.25s ease;
                }

                .flags-panel.open {
                    transform: translate(0, 0);
                    opacity: 1;
                    pointer-events: auto;
                }

                .flags-panel-header {
                    padding-bottom: 12px;
                    border-bottom: 1px solid #444;
                    color: #ec4899;
                    font-size: 13px;
                    font-weight: bold;
                    letter-spacing: 0.5px;
                }

                .flags-panel-body {
                    flex: 1;
                    min-height: 0;
                    overflow-y: auto;
                    overflow-x: hidden;
                    scrollbar-width: none;
                    -ms-overflow-style: none;

                    padding-top: 10px;
                }

                .flags-panel-body::-webkit-scrollbar {
                    display: none;
                }

                .flags-panel-empty {
                    color: #888;
                    font-size: 13px;
                    padding: 4px;
                }

                .flags-panel-row {
                    display: grid;
                    grid-template-columns: 22px minmax(0, 1fr) max-content;
                    align-items: center;
                    column-gap: 4px;

                    padding: 4px;
                    font-size: 13px;
                }

                .flags-panel-name {
                    color: #eee;
                    overflow: hidden;
                    text-overflow: ellipsis;
                    white-space: nowrap;
                }

                .flags-panel-value {
                    font-weight: bold;
                }

                /* CONSOLE WINDOW */

                .console {
                    display: flex;
                    flex-direction: column;

                    position: absolute;
                    bottom: 0;
                    left: 50%;

                    width: 50%;
                    height: 40vh;
                    min-height: 220px;
                    max-height: 450px;

                    padding: 18px 22px;

                    background: rgba(12, 12, 16, 0.97);
                    border: 1px solid rgba(236, 72, 153, 0.5);
                    border-bottom: none;
                    border-radius: 12px 12px 0 0;

                    box-shadow: 0 -8px 35px rgba(0, 0, 0, 0.4);

                    transform: translate(-50%, 100%);
                    opacity: 0;

                    pointer-events: none;

                    transition:
                        transform 0.35s cubic-bezier(0.2, 0.8, 0.2, 1),
                        opacity 0.25s ease;
                }

                .console.open {
                    transform: translate(-50%, 0);
                    opacity: 1;
                    pointer-events: auto;
                }

                /* HEADER */

                .header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    padding-bottom: 12px;
                    border-bottom: 1px solid #444;
                    color: #ec4899;
                    font-size: 14px;
                    font-weight: bold;
                }

                .header-title {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                }

                .dev-status {
                    font-size: 14px;
                    // padding-left: 20px;
                    line-height: 1;
                    color: #888;
                    transition: color 0.2s ease;
                }

                .dev-status.enabled {
                    color: #4ade80;
                }

                .dev-status.disabled {
                    color: #f87171;
                }

                .close {
                    cursor: pointer;
                    border: none;
                    background: none;
                    color: #aaa;
                    font-size: 22px;
                }

                .close:hover {
                    color: white;
                }

                /* OUTPUT */

                .output {
                    flex: 1;
                    min-height: 0;
                    overflow-y: auto;
                    overflow-x: hidden;
                    scrollbar-width: none;
                    -ms-overflow-style: none;

                    padding: 12px 0;
                    font-size: 13px;
                    line-height: 1.6;
                    white-space: pre-wrap;
                    overflow-wrap: anywhere;
                }

                .output::-webkit-scrollbar {
                    display: none;
                }

                .line {
                    margin-bottom: 0;
                    padding: 4px 8px;
                    border-radius: 0;
                }

                .output > .line {
                    border-bottom: 1px solid #383838;
                }

                .system {
                    color: #ec4899;
                }

                .success {
                    color: #4ade80;
                }

                .error {
                    color: #f87171;
                }

                /* COMMAND OUTPUT */

                .command-output {
                    display: flex;
                    flex-direction: column;
                }

                .command-output.completed {
                    border-bottom: 1px solid #383838;
                }

                .command-line {
                    display: grid;
                    grid-template-columns: 15px minmax(70px, max-content) max-content;
                    column-gap: 8px;
                    align-items: baseline;

                    padding: 4px 8px;
                }

                .command-prompt {
                    color: #999;
                }

                .command-name {
                    white-space: nowrap;
                }

                .command-success {
                    color: #4ade80;
                }

                .command-error {
                    color: #f87171;
                }

                .command-description {
                    color: #999;
                    min-width: 0;
                    overflow-wrap: anywhere;
                }

                /* INPUT */

                .input-area {
                    position: relative;
                    border-top: 1px solid #444;

                    margin-top: 20px;
                    padding-top: 12px;
                }

                .input-row {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                }

                .prompt {
                    color: #ec4899;
                    font-weight: bold;
                }

                input {
                    flex: 1;
                    min-width: 0;
                    border: none;
                    outline: none;
                    background: transparent;
                    color: white;
                    font: inherit;
                    font-size: 14px;
                }

                /* AUTOCOMPLETE */

                .suggestions {
                    display: none;
                    position: absolute;
                    bottom: 100%;
                    left: 0;
                    width: 100%;
                    padding: 8px;
                    background: #171717;
                    border: 1px solid #444;
                    border-radius: 6px;
                }

                .suggestions.visible {
                    display: block;
                }

                .suggestion {
                display: grid;
                grid-template-columns: 30px max-content minmax(0, 1fr);
                align-items: center;
                gap: 0;

                padding: 6px 9px;
                color: #aaa;
                cursor: pointer;
                }

                .suggestion-name {
                min-width: 60px;
                width: auto;
                overflow: hidden;
                text-overflow: ellipsis;
                white-space: nowrap;
                }

                .suggestion-name.long {
                margin-right: 12px;
                }

                .suggestion-description {
                min-width: 0;
                color: #777;
                overflow: hidden;
                text-overflow: ellipsis;
                white-space: nowrap;
                }

                .suggestion.selected {
                    background: #333;
                    color: #ec4899;
                }

                .suggestion-icon {
                    width: 30px;
                }                

                .suggestion.selected .suggestion-description {
                    color: #aaa;
                }

                /* MOBILE */

                @media (max-width: 768px) {
                    .console {
                        width: 100%;
                        height: 45vh;
                        min-height: 200px;
                        max-height: 450px;
                        padding: 14px;
                    }

                    .flags-panel {
                        display: none;
                    }
                }

                /* REDUCED MOTION */

                @media (prefers-reduced-motion: reduce) {
                    .console {
                        transition: none;
                    }

                    .flags-panel {
                        transition: none;
                    }

                    .dev-status {
                        transition: none;
                    }
                }
            </style>

            <div class="flags-panel">
                <div class="flags-panel-header">FLAGS</div>
                <div class="flags-panel-body"></div>
            </div>

            <div class="console">
                <div class="header">
                    <div class="header-title">
                        <span>${this.Config.Title}</span>

                        <span
                            class="dev-status disabled"
                            title="Developer mode disabled"
                            aria-label="Developer mode disabled"
                        >Mode: 👤</span>
                    </div>

                    <button class="close" title="Close console">×</button>
                </div>

                <div class="output"></div>

                <div class="input-area">
                    <div class="suggestions"></div>

                    <div class="input-row">
                        <span class="prompt">></span>

                        <input
                            type="text"
                            autocomplete="off"
                            autocapitalize="off"
                            spellcheck="false"
                            placeholder="Enter command..."
                        >
                    </div>
                </div>
            </div>
        `;
    }

    // ==============================================
    // CACHE ELEMENTS
    // ==============================================

    CacheElements() {
        this.ConsoleElement =
            this.shadowRoot.querySelector(".console");

        this.OutputElement =
            this.shadowRoot.querySelector(".output");

        this.InputElement =
            this.shadowRoot.querySelector("input");

        this.SuggestionsElement =
            this.shadowRoot.querySelector(".suggestions");

        this.CloseButton =
            this.shadowRoot.querySelector(".close");

        this.DevStatusElement =
            this.shadowRoot.querySelector(".dev-status");

        this.FlagsPanelElement =
            this.shadowRoot.querySelector(".flags-panel");

        this.FlagsPanelBody =
            this.shadowRoot.querySelector(".flags-panel-body");
    }

    // ==============================================
    // DEV STATUS
    // ==============================================

    UpdateDevStatus() {
        const IsDevMode = DevFlags.dev === true;

        this.DevStatusElement.textContent =
            IsDevMode ? " ~ 🐸 DEV" : " ~ 👤 USER";

        this.DevStatusElement.classList.toggle(
            "enabled",
            IsDevMode
        );

        this.DevStatusElement.classList.toggle(
            "disabled",
            !IsDevMode
        );

        this.DevStatusElement.title = IsDevMode
            ? "Developer mode enabled"
            : "Developer mode disabled";

        this.DevStatusElement.setAttribute(
            "aria-label",
            this.DevStatusElement.title
        );
    }

    // ==============================================
    // FLAGS PANEL
    // ==============================================

    RenderFlagsPanel() {
        const Entries = Object.entries(DevFlags);

        this.FlagsPanelBody.innerHTML = "";

        if (Entries.length === 0) {
            const Empty = document.createElement("div");

            Empty.className = "flags-panel-empty";
            Empty.textContent = "No flags found.";

            this.FlagsPanelBody.appendChild(Empty);

            return;
        }

        for (const [Name, Value] of Entries) {

            const Row = document.createElement("div");
            Row.className = "flags-panel-row";

            // FLAG ICON.

            const IconElement = document.createElement("span");
            IconElement.textContent = "🏴";

            // FLAG NAME.

            const NameElement = document.createElement("span");
            NameElement.className = "flags-panel-name";
            NameElement.textContent = Name;

            // FLAG VALUE.

            const ValueElement = document.createElement("span");
            ValueElement.className = "flags-panel-value";

            ValueElement.textContent =
                typeof Value === "object"
                    ? JSON.stringify(Value)
                    : String(Value);

            ValueElement.style.color =
                Value === true ? "#4ade80" :
                Value === false ? "#f87171" :
                "#facc15";

            Row.append(IconElement, NameElement, ValueElement);

            this.FlagsPanelBody.appendChild(Row);
        }
    }

    UpdateFlagsPanelVisibility() {
        this.FlagsPanelElement.classList.toggle(
            "open",
            this.IsOpen && this.IsFlagsPanelOpen
        );
    }

    ToggleFlagsPanel() {
        this.IsFlagsPanelOpen = !this.IsFlagsPanelOpen;

        this.UpdateFlagsPanelVisibility();
    }

    // ==============================================
    // EVENTS
    // ==============================================

    RegisterEvents() {

        // Global keyboard listener.

        window.addEventListener("keydown", event => {

            if (event.key !== "Enter") return;

            const path = event.composedPath();

            const isTyping = path.some(element =>
                element instanceof HTMLElement &&
                (
                    element.isContentEditable ||
                    ["INPUT", "TEXTAREA", "SELECT"].includes(element.tagName)
                )
            );

            // ALREADY TYPING SOMEWHERE (INCLUDING OUR OWN INPUT).
            // LET THE EVENT GO THROUGH NORMALLY.

            if (isTyping) return;

            event.preventDefault();

            // CONSOLE IS OPEN BUT FOCUS DRIFTED AWAY FROM THE INPUT.
            // JUST REFOCUS IT INSTEAD OF RE-OPENING.

            if (this.IsOpen) {
                this.InputElement.focus();
                return;
            }

            this.Open();

        }, true);

        // Input handling.

        this.InputElement.addEventListener("keydown", event => {
            this.HandleInputKey(event);
        });

        this.InputElement.addEventListener("input", () => {
            this.UpdateSuggestions();
        });

        // Close button.

        this.CloseButton.addEventListener("click", () => {
            this.Close();
        });

        // Close with Escape.

        this.shadowRoot.addEventListener("keydown", event => {
            if (event.key === "Escape") {
                this.Close();
            }
        });
    }

    // ==============================================
    // OPEN / CLOSE
    // ==============================================

    Open() {
        if (this.IsOpen) return;

        this.IsOpen = true;

        this.ConsoleElement.classList.add("open");
        this.UpdateFlagsPanelVisibility();

        this.InputElement.focus();
        this.UpdateSuggestions();
    }

    Close() {
        if (!this.IsOpen) return;

        this.IsOpen = false;

        this.ConsoleElement.classList.remove("open");
        this.UpdateFlagsPanelVisibility();

        this.InputElement.value = "";

        this.HideSuggestions();

        this.InputElement.blur();
    }

    // ==============================================
    // OUTPUT
    // ==============================================
Print(message, type = "normal") {
    const line = document.createElement("div");

    line.className = `line ${type}`;
    line.textContent = message;

    // COMMAND FEEDBACK STYLE.

    line.style.color = "#ddd";
    line.style.marginLeft = "23px";
    line.style.padding = "2px 8px";

    const LastCommand =
        this.OutputElement.querySelector(
            ".command-output:not(.completed)"
        );

    if (LastCommand) {
        LastCommand.appendChild(line);
    } else {
        this.OutputElement.appendChild(line);
    }

    this.OutputElement.scrollTop =
        this.OutputElement.scrollHeight;
}

    Clear() {
        this.OutputElement.innerHTML = "";
    }

    // ==============================================
    // COMMAND REGISTRATION
    // ==============================================

    RegisterCommand(command) {
        this.Commands.push({
            Name: command.Name.toLowerCase(),
            Description: command.Description ?? "",
            DevOnly: command.DevOnly ?? false,
            Execute: command.Execute
        });
    }

    RegisterCommands() {
        DevCommands.forEach(command => {
            this.RegisterCommand(command);
        });
    }

    // ==============================================
    // COMMAND EXECUTION
    // ==============================================

    ExecuteCommand(input) {
        const parts = input.trim().split(/\s+/);
        const commandName = parts.shift()?.toLowerCase();

        if (!commandName) return;

        const command = this.Commands.find(
            item => item.Name === commandName
        );

        // CREATE COMMAND OUTPUT.

        const CreateCommandLine = (commandColor, description) => {

            // COMPLETE THE PREVIOUS COMMAND.

            const PreviousCommand =
                this.OutputElement.querySelector(
                    ".command-output:not(.completed)"
                );

            if (PreviousCommand) {
                PreviousCommand.classList.add("completed");
            }

            // CREATE A NEW CONTAINER FOR EVERY COMMAND.

            const outputContainer = document.createElement("div");
            outputContainer.className = "command-output";

            const line = document.createElement("div");
            line.className = "command-line";

            const prompt = document.createElement("span");
            prompt.className = "command-prompt";
            prompt.textContent = ">";

            const commandText = document.createElement("strong");
            commandText.className = `command-name ${commandColor}`;
            commandText.textContent = input;

            const descriptionText = document.createElement("span");
            descriptionText.className = "command-description";
            descriptionText.textContent = `→ ${description}`;

            line.append(prompt, commandText, descriptionText);

            outputContainer.appendChild(line);

            // APPEND NEW COMMAND AFTER ALL PREVIOUS OUTPUT.

            this.OutputElement.appendChild(outputContainer);

            this.OutputElement.scrollTop =
                this.OutputElement.scrollHeight;

            return outputContainer;
        };

        // UNKNOWN COMMAND.

        if (!command) {
            CreateCommandLine(
                "command-error",
                "Unknown command!"
            );

            return;
        }

        // DEVELOPER PERMISSIONS.

        if (command.DevOnly && !DevFlags.dev) {
            CreateCommandLine(
                "command-error",
                "Developer mode is required."
            );

            return;
        }

        // SUCCESSFUL COMMAND.

        const outputContainer = CreateCommandLine(
            "command-success",
            command.Description
        );

        try {
            const result = command.Execute({
                Console: this,
                OutputElement: outputContainer,
                Args: parts,
                Input: input,
                Flags: DevFlags
            });

            // UPDATE DEVELOPER MODE INDICATOR.

            this.UpdateDevStatus();

            if (result?.Message) {
                this.Print(
                    result.Message,
                    result.Type ?? "success"
                );
            }

        } catch (error) {
            this.UpdateDevStatus();

            this.Print(
                `Command error: ${error.message}`,
                "error"
            );

            console.error(error);
        }
    }

    // ==============================================
    // INPUT & HISTORY
    // ==============================================

    HandleInputKey(event) {
        switch (event.key) {

            case "Enter": {
                event.preventDefault();

                const input = this.InputElement.value.trim();

                if (!input) return;

                const matches = this.Suggestions.filter(command =>
                    command.Name.startsWith(input.toLowerCase())
                ).slice(0, this.Config.MaxSuggestions);

                if (
                    !input.includes(" ") &&
                    matches.length > 0 &&
                    this.SuggestionsElement.classList.contains("visible")
                ) {
                    const selectedCommand =
                        matches[this.SelectedSuggestion % matches.length];

                    this.ExecuteCommand(selectedCommand.Name);
                } else {
                    this.ExecuteCommand(input);
                }

                // SAVE HISTORY.

                this.History.unshift(input);

                if (this.History.length > this.Config.MaxHistory) {
                    this.History.pop();
                }

                this.HistoryIndex = -1;

                this.InputElement.value = "";
                this.HideSuggestions();

                break;
            }

            case "ArrowUp": {
                event.preventDefault();

                if (this.SuggestionsElement.classList.contains("visible")) {
                    const matches = this.Suggestions.filter(command =>
                        command.Name.startsWith(
                            this.InputElement.value.toLowerCase()
                        )
                    ).slice(0, this.Config.MaxSuggestions);

                    if (matches.length > 0) {
                        this.SelectedSuggestion =
                            (this.SelectedSuggestion - 1 + matches.length) %
                            matches.length;

                        this.UpdateSuggestions();
                    }

                    return;
                }

                if (this.History.length === 0) return;

                this.HistoryIndex = Math.min(
                    this.HistoryIndex + 1,
                    this.History.length - 1
                );

                this.InputElement.value =
                    this.History[this.HistoryIndex];

                this.UpdateSuggestions();

                break;
            }

            case "ArrowDown": {
                event.preventDefault();

                if (this.SuggestionsElement.classList.contains("visible")) {
                    const matches = this.Suggestions.filter(command =>
                        command.Name.startsWith(
                            this.InputElement.value.toLowerCase()
                        )
                    ).slice(0, this.Config.MaxSuggestions);

                    if (matches.length > 0) {
                        this.SelectedSuggestion =
                            (this.SelectedSuggestion + 1) % matches.length;

                        this.UpdateSuggestions();
                    }

                    return;
                }

                this.HistoryIndex--;

                if (this.HistoryIndex < 0) {
                    this.HistoryIndex = -1;
                    this.InputElement.value = "";
                } else {
                    this.InputElement.value =
                        this.History[this.HistoryIndex];
                }

                this.UpdateSuggestions();

                break;
            }

            case "ArrowRight":
            case "Tab": {
                if (this.Suggestions.length > 0) {
                    event.preventDefault();
                    this.CompleteSuggestion();
                }

                break;
            }

            case "ArrowLeft": {
                this.HideSuggestions();
                break;
            }
        }
    }

    // ==============================================
    // AUTOCOMPLETE
    // ==============================================

    get Suggestions() {
        return [...this.Commands].sort((A, B) =>
            A.Name.localeCompare(B.Name)
        );
    }

    UpdateSuggestions() {
        const value = this.InputElement.value.toLowerCase();

        if (!value || value.includes(" ")) {
            this.HideSuggestions();
            return;
        }

        const matches = this.Suggestions.filter(command =>
            command.Name.startsWith(value)
        ).slice(0, this.Config.MaxSuggestions);

        if (matches.length === 0) {
            this.HideSuggestions();
            return;
        }

        this.SelectedSuggestion = Math.min(
            this.SelectedSuggestion,
            matches.length - 1
        );

        this.SuggestionsElement.innerHTML = "";

        matches.forEach((command, index) => {
            const item = document.createElement("div");

            item.className =
                `suggestion ${index === this.SelectedSuggestion ? "selected" : ""}`;

            // ICON COLUMN.

            const icon = document.createElement("span");
            icon.className = "suggestion-icon";
            icon.textContent = command.DevOnly ? "🔑" : "👤";

            // COMMAND NAME COLUMN.
        const name = document.createElement("span");
        name.className = "suggestion-name";
        name.textContent = command.Name;

        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d");

        context.font = getComputedStyle(this.InputElement).font;

        if (context.measureText(command.Name).width > 60) {
        name.classList.add("long");
        }

            // DESCRIPTION COLUMN.

            const description = document.createElement("span");
            description.className = "suggestion-description";
            description.textContent = command.Description;

            item.append(icon, name, description);

            // CLICK SUGGESTION.

            item.addEventListener("click", () => {
                this.InputElement.value = command.Name;
                this.ExecuteCommand(command.Name);

                this.InputElement.value = "";
                this.HideSuggestions();
                this.InputElement.focus();
            });

            this.SuggestionsElement.appendChild(item);
        });

        this.SuggestionsElement.classList.add("visible");
    }

    CompleteSuggestion() {
        const matches = this.Suggestions.filter(command =>
            command.Name.startsWith(
                this.InputElement.value.toLowerCase()
            )
        );

        if (matches.length === 0) return;

        this.InputElement.value =
            matches[this.SelectedSuggestion % matches.length].Name + " ";

        this.HideSuggestions();
    }

    HideSuggestions() {
        this.SuggestionsElement.classList.remove("visible");
        this.SelectedSuggestion = 0;
    }
}

// ==============================================
// REGISTER COMPONENT
// ==============================================

if (!customElements.get("dev-console")) {
    customElements.define("dev-console", DevConsole);
}