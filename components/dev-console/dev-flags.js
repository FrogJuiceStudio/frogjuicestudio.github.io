const STORAGE_KEY = "FrogjuiceStudio_Flags";

const FlagListeners = new Set();

function NotifyFlagListeners() {
    for (const Callback of FlagListeners) {
        Callback(DevFlags);
    }
}

export function SubscribeToFlags(Callback) {
    FlagListeners.add(Callback);

    return () => {
        FlagListeners.delete(Callback);
    };
}

function LoadFlags() {
    try {
        return JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? {};
    } catch {
        return {};
    }
}

const StoredFlags = LoadFlags();

export const DevFlags = new Proxy(
    {
        dev: false,
        ...StoredFlags
    },
    {
        set(Target, Property, Value) {
            Target[Property] = Value;

            try {
                localStorage.setItem(
                    STORAGE_KEY,
                    JSON.stringify(Target)
                );
            } catch (Error) {
                console.error("Could not save developer flags:", Error);
            }

            NotifyFlagListeners();

            return true;
        }
    }
);