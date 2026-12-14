import { DevFlags } from "./dev-flags.js";

// ==============================================
// SHARED LIST CONFIGURATION
// ==============================================

const ListStyle = {
    Margin: "4px 0",
    Padding: "4px 0",

    // INDENT OF BOTH LISTS.
    Indent: "24px",

    LinePadding: "4px 8px",
    LineMarginBottom: "0",

    GridTemplateColumns: "30px minmax(60px, max-content) minmax(0, 1fr)",
    ColumnGap: "8px",
    AlignItems: "center",

    IconWidth: "30px",

    // NAMES LONGER THAN THIS GET EXTRA BREATHING ROOM
    // BEFORE THE DESCRIPTION, SINCE THEY FILL THE WHOLE
    // NAME COLUMN AND WOULD OTHERWISE SIT RIGHT AGAINST IT.

    LongNameLength: 7,
    LongNameExtraSpacing: "12px"
};

// ==============================================
// SHARED LIST FUNCTIONS
// ==============================================

const CreateListContainer = () => {
    const Container = document.createElement("div");

    Container.style.margin = ListStyle.Margin;
    Container.style.padding = ListStyle.Padding;
    Container.style.marginLeft = ListStyle.Indent;

    return Container;
};

const CreateListLine = () => {
    const Line = document.createElement("div");

    Line.className = "line";

    Line.style.display = "grid";
    Line.style.gridTemplateColumns =
        ListStyle.GridTemplateColumns;

    Line.style.columnGap = ListStyle.ColumnGap;
    Line.style.alignItems = ListStyle.AlignItems;
    Line.style.padding = ListStyle.LinePadding;
    Line.style.marginBottom = ListStyle.LineMarginBottom;

    return Line;
};

// ONLY LONG NAMES GET PUSHED AWAY FROM THE DESCRIPTION;
// SHORT NAMES ALREADY HAVE ROOM FROM THE SHARED GRID COLUMN.

const ApplyNameSpacing = (NameElement, DescriptionElement, Name) => {
    if (Name.length > ListStyle.LongNameLength) {
        DescriptionElement.style.marginLeft =
            ListStyle.LongNameExtraSpacing;
    }
};

// ==============================================
// TOGGLEABLE FLAG COMMAND FACTORY
//
// BUILDS A "<name> [true/false]" COMMAND THAT SETS,
// CLEARS OR TOGGLES ONE DevFlags PROPERTY. USED FOR
// EVERY PLAIN ON/OFF FLAG SO THE true/false/TOGGLE
// LOGIC ONLY EXISTS IN ONE PLACE.
// ==============================================

const CreateToggleFlagCommand = ({
    Name,
    Description,
    FlagName = Name,
    Label = `${Name} mode`,
    Default = false,
    DevOnly = false
}) => {

    // SEED THE FLAG'S STARTING VALUE THE FIRST TIME IT'S
    // EVER SEEN (NOTHING STORED FOR IT YET).

    if (DevFlags[FlagName] === undefined) {
        DevFlags[FlagName] = Default;
    }

    return {
        Name,
        Description,
        DevOnly,

        Execute: ({ Args }) => {

            const Argument = Args[0]?.toLowerCase();

            // SET EXPLICIT VALUE.

            if (Argument === "true") {
                DevFlags[FlagName] = true;
            }

            else if (Argument === "false") {
                DevFlags[FlagName] = false;
            }

            // TOGGLE VALUE.

            else if (Argument === undefined) {
                DevFlags[FlagName] = !DevFlags[FlagName];
            }

            // INVALID ARGUMENT.

            else {
                return {
                    Message: `Usage: ${Name} [true/false]`,
                    Type: "error"
                };
            }

            return {
                Message: `${Label} ${DevFlags[FlagName] ? "enabled" : "disabled"}.`,
                Type: "success"
            };
        }
    };
};

export const DevCommands = [

    // ==============================================
    // DEV
    // ==============================================

    CreateToggleFlagCommand({
        Name: "dev",
        Description: "sets developer mode.",
        Default: true
    }),

    // ==============================================
    // DEBUG
    // ==============================================

    CreateToggleFlagCommand({
        Name: "debug",
        Description: "sets debug mode.",
        Default: true
    }),

    // ==============================================
    // BOOTSCREEN
    // ==============================================

    CreateToggleFlagCommand({
        Name: "bootscreen",
        Description: "sets local bootscreen visibility.",
        Label: "local bootscreen",
        Default: true
    }),

    // ==============================================
    // RESET
    // ==============================================

    {
        Name: "reset",
        Description: "wipes local storage, cookies and caches, then reloads.",
        DevOnly: true,

        Execute: () => {

            // LOCAL STORAGE (INCLUDES SAVE DATA AND DEV FLAGS).

            try {
                localStorage.clear();
            } catch (Error) {
                console.error("Could not clear localStorage:", Error);
            }

            // SESSION STORAGE.

            try {
                sessionStorage.clear();
            } catch (Error) {
                console.error("Could not clear sessionStorage:", Error);
            }

            // COOKIES.

            try {
                for (const Cookie of document.cookie.split(";")) {
                    const Name = Cookie.split("=")[0].trim();

                    if (!Name) continue;

                    document.cookie =
                        `${Name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/`;
                }
            } catch (Error) {
                console.error("Could not clear cookies:", Error);
            }

            // CACHE STORAGE (SERVICE WORKER CACHES, IF ANY).

            if (window.caches?.keys) {
                caches.keys()
                    .then((Keys) => Promise.all(
                        Keys.map((Key) => caches.delete(Key))
                    ))
                    .catch((Error) => {
                        console.error("Could not clear caches:", Error);
                    });
            }

            // GIVE THE MESSAGE A MOMENT TO BE READ BEFORE THE
            // RELOAD WIPES THE CONSOLE OUT FROM UNDER IT.

            setTimeout(() => {
                window.location.reload();
            }, 600);

            return {
                Message: "Local data wiped. Reloading...",
                Type: "success"
            };
        }
    },

    // ==============================================
    // HELP
    // ==============================================

    {
        Name: "help",
        Description: "show commands.",
        DevOnly: false,

        Execute: ({ Console, OutputElement }) => {

            const Container = CreateListContainer();

            const SortedCommands = [...Console.Commands].sort((A, B) =>
                A.Name.localeCompare(B.Name)
            );

            for (const Command of SortedCommands) {
                const Icon = Command.DevOnly ? "🐸" : "👤";

                const Line = CreateListLine();

                // COMMAND ICON.

                const IconElement = document.createElement("span");
                IconElement.textContent = Icon;

                // COMMAND NAME.

                const NameElement = document.createElement("span");
                NameElement.textContent = Command.Name;
                NameElement.style.color = "#eee";
                NameElement.style.whiteSpace = "nowrap";

                // COMMAND DESCRIPTION.

                const DescriptionElement = document.createElement("span");
                DescriptionElement.textContent = Command.Description;
                DescriptionElement.style.color = "#888";

                ApplyNameSpacing(
                    NameElement,
                    DescriptionElement,
                    Command.Name
                );

                Line.append(
                    IconElement,
                    NameElement,
                    DescriptionElement
                );

                Container.appendChild(Line);
            }

            OutputElement.appendChild(Container);

            Console.OutputElement.scrollTop =
                Console.OutputElement.scrollHeight;
        }
    },

    // ==============================================
    // FLAGS
    // ==============================================

    {
        Name: "flags",
        Description: "show flags and their value.",
        DevOnly: true,

        Execute: ({ Console, OutputElement }) => {

            const Container = CreateListContainer();

            const Entries = Object.entries(DevFlags);

            if (Entries.length === 0) {
                const Empty = document.createElement("div");

                Empty.textContent = "No flags found.";
                Empty.style.color = "#888";
                Empty.style.padding = ListStyle.LinePadding;

                Container.appendChild(Empty);
            }

            for (const [Name, Value] of Entries) {

                const Line = CreateListLine();

                // FLAG ICON.

                const IconElement = document.createElement("span");
                IconElement.textContent = "🏴";

                // FLAG NAME.

                const NameElement = document.createElement("span");
                NameElement.textContent = Name;
                NameElement.style.color = "#eee";
                NameElement.style.whiteSpace = "nowrap";

                // FLAG VALUE.

                const ValueElement = document.createElement("span");

                ValueElement.textContent =
                    typeof Value === "object"
                        ? JSON.stringify(Value)
                        : String(Value);

                ValueElement.style.color =
                    Value === true ? "#4ade80" :
                    Value === false ? "#f87171" :
                    "#facc15";

                ApplyNameSpacing(
                    NameElement,
                    ValueElement,
                    Name
                );

                Line.append(
                    IconElement,
                    NameElement,
                    ValueElement
                );

                Container.appendChild(Line);
            }

            OutputElement.appendChild(Container);

            Console.OutputElement.scrollTop =
                Console.OutputElement.scrollHeight;
        }
    },

    {
    Name: "show_flags",
    Description: "Toggle flag panel.",
    DevOnly: false,
        Execute: ({ Console }) => {
            Console.ToggleFlagsPanel();
            return {
                Message: `Flags panel ${Console.IsFlagsPanelOpen ? "shown." : "hidden."}`,
                Type: "success"
            };
        }
    },

    // ==============================================
    // RELOAD
    // ==============================================

    {
        Name: "reload",
        Description: "reload the page.",
        DevOnly: false,

        Execute: () => {
            window.location.reload();
        }
    },

    // ==============================================
    // CLOSE
    // ==============================================

    {
        Name: "close",
        Description: "close the console.",
        DevOnly: false,

        Execute: ({ Console }) => {
            Console.Close();
        }
    },

    {
        Name: "x",
        Description: "close console.",
        DevOnly: false,

        Execute: ({ Console }) => {
            Console.Close();
        }
    },

    // ==============================================
    // CLEAR
    // ==============================================

    {
        Name: "clear",
        Description: "clear console.",
        DevOnly: false,

        Execute: ({ Console }) => {
            Console.Clear();
        }
    }

];