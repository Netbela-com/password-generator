import { WORDS } from "./wordlist";

export type Mode = "password" | "passphrase" | "pin";

export type Settings = {
    mode: Mode;
    password: {
        length: number;
        lowercase: boolean;
        uppercase: boolean;
        numbers: boolean;
        symbols: boolean;
        excludeAmbiguous: boolean;
    };
    passphrase: {
        words: number;
        separator: string;
        capitalize: boolean;
        includeNumber: boolean;
    };
    pin: {
        length: number;
    };
};

export const DEFAULT_SETTINGS: Settings = {
    mode: "password",
    password: {
        length: 20,
        lowercase: true,
        uppercase: true,
        numbers: true,
        symbols: true,
        excludeAmbiguous: false,
    },
    passphrase: {
        words: 5,
        separator: "-",
        capitalize: true,
        includeNumber: true,
    },
    pin: {
        length: 6,
    },
};

export const LIMITS = {
    password: { min: 8, max: 64 },
    passphrase: { min: 3, max: 10 },
    pin: { min: 4, max: 12 },
} as const;

export const SEPARATORS = ["-", ".", "_", " "] as const;

export const CHARACTER_CLASSES = ["lowercase", "uppercase", "numbers", "symbols"] as const;
export type CharacterClass = (typeof CHARACTER_CLASSES)[number];

const CHARSETS: Record<CharacterClass, string> = {
    lowercase: "abcdefghijklmnopqrstuvwxyz",
    uppercase: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
    numbers: "0123456789",
    symbols: "!@#$%^&*()_-+=?",
};

const AMBIGUOUS = new Set("il1IoO0");

/** A uniformly distributed integer in [0, max), without modulo bias. */
function randomInt(max: number): number {
    const buffer = new Uint32Array(1);
    const limit = Math.floor(0x1_0000_0000 / max) * max;

    do {
        crypto.getRandomValues(buffer);
    } while (buffer[0] >= limit);

    return buffer[0] % max;
}

function pick<T>(items: ArrayLike<T>): T {
    return items[randomInt(items.length)];
}

function shuffle<T>(items: T[]): T[] {
    for (let i = items.length - 1; i > 0; i--) {
        const j = randomInt(i + 1);
        [items[i], items[j]] = [items[j], items[i]];
    }

    return items;
}

/** The character sets in use, one per enabled class. Never empty. */
function activeCharsets(options: Settings["password"]): string[] {
    const sets = CHARACTER_CLASSES.filter((name) => options[name]).map((name) =>
        options.excludeAmbiguous ? [...CHARSETS[name]].filter((char) => !AMBIGUOUS.has(char)).join("") : CHARSETS[name],
    );

    return sets.length > 0 ? sets : [CHARSETS.lowercase];
}

function generatePassword(options: Settings["password"]): string {
    const sets = activeCharsets(options);
    const all = sets.join("");

    // One character from every enabled class, so the result is always accepted
    // by sites demanding "at least one digit"; the rest from the whole pool.
    const chars = sets.map((set) => pick(set));
    while (chars.length < options.length) {
        chars.push(pick(all));
    }

    return shuffle(chars).join("");
}

function generatePassphrase(options: Settings["passphrase"]): string {
    const words = Array.from({ length: options.words }, () => {
        const word = pick(WORDS);

        return options.capitalize ? word[0].toUpperCase() + word.slice(1) : word;
    });

    if (options.includeNumber) {
        words[randomInt(words.length)] += String(randomInt(10));
    }

    return words.join(options.separator);
}

function generatePin(options: Settings["pin"]): string {
    return Array.from({ length: options.length }, () => pick(CHARSETS.numbers)).join("");
}

export function generate(settings: Settings): string {
    switch (settings.mode) {
        case "password":
            return generatePassword(settings.password);
        case "passphrase":
            return generatePassphrase(settings.passphrase);
        case "pin":
            return generatePin(settings.pin);
    }
}

/** Entropy in bits of the way the value was generated, not of the value itself. */
export function entropyBits(settings: Settings): number {
    switch (settings.mode) {
        case "password":
            return settings.password.length * Math.log2(activeCharsets(settings.password).join("").length);
        case "passphrase": {
            const { words, includeNumber } = settings.passphrase;

            return words * Math.log2(WORDS.length) + (includeNumber ? Math.log2(10 * words) : 0);
        }
        case "pin":
            return settings.pin.length * Math.log2(10);
    }
}

export type Strength = {
    label: "Zwak" | "Matig" | "Goed" | "Sterk";
    level: 1 | 2 | 3 | 4;
};

export function strength(bits: number): Strength {
    if (bits < 45) return { label: "Zwak", level: 1 };
    if (bits < 65) return { label: "Matig", level: 2 };
    if (bits < 90) return { label: "Goed", level: 3 };

    return { label: "Sterk", level: 4 };
}

/** Assumed attacker: an offline attack on a fast hash with a serious GPU rig. */
const GUESSES_PER_SECOND = 1e11;

const UNITS: [seconds: number, singular: string, plural: string][] = [
    [60, "seconde", "seconden"],
    [60, "minuut", "minuten"],
    [24, "uur", "uur"],
    [365.25, "dag", "dagen"],
    [1000, "jaar", "jaar"],
    [1000, "duizend jaar", "duizend jaar"],
    [1000, "miljoen jaar", "miljoen jaar"],
    [1000, "miljard jaar", "miljard jaar"],
];

/** Average time to guess the value, in words. */
export function crackTime(bits: number): string {
    let amount = 2 ** (bits - 1) / GUESSES_PER_SECOND;

    if (amount < 1) return "minder dan een seconde";

    for (const [size, singular, plural] of UNITS) {
        if (amount < size) {
            const rounded = Math.round(amount);

            return `${rounded} ${rounded === 1 ? singular : plural}`;
        }
        amount /= size;
    }

    return "langer dan het heelal bestaat";
}

/** Restore saved settings, ignoring anything that does not fit the current shape. */
export function parseSettings(raw: string | null): Settings {
    try {
        const saved = JSON.parse(raw ?? "null");
        if (typeof saved !== "object" || saved === null) return DEFAULT_SETTINGS;

        const clamp = (value: unknown, { min, max }: { min: number; max: number }, fallback: number) =>
            typeof value === "number" && Number.isInteger(value) ? Math.min(max, Math.max(min, value)) : fallback;
        const bool = (value: unknown, fallback: boolean) => (typeof value === "boolean" ? value : fallback);
        const d = DEFAULT_SETTINGS;

        return {
            mode: ["password", "passphrase", "pin"].includes(saved.mode) ? saved.mode : d.mode,
            password: {
                length: clamp(saved.password?.length, LIMITS.password, d.password.length),
                lowercase: bool(saved.password?.lowercase, d.password.lowercase),
                uppercase: bool(saved.password?.uppercase, d.password.uppercase),
                numbers: bool(saved.password?.numbers, d.password.numbers),
                symbols: bool(saved.password?.symbols, d.password.symbols),
                excludeAmbiguous: bool(saved.password?.excludeAmbiguous, d.password.excludeAmbiguous),
            },
            passphrase: {
                words: clamp(saved.passphrase?.words, LIMITS.passphrase, d.passphrase.words),
                separator: SEPARATORS.includes(saved.passphrase?.separator) ? saved.passphrase.separator : d.passphrase.separator,
                capitalize: bool(saved.passphrase?.capitalize, d.passphrase.capitalize),
                includeNumber: bool(saved.passphrase?.includeNumber, d.passphrase.includeNumber),
            },
            pin: {
                length: clamp(saved.pin?.length, LIMITS.pin, d.pin.length),
            },
        };
    } catch {
        return DEFAULT_SETTINGS;
    }
}
