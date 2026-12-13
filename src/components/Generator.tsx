"use client";

import { useEffect, useState } from "react";
import {
    CHARACTER_CLASSES,
    type CharacterClass,
    crackTime,
    entropyBits,
    generate,
    LIMITS,
    type Mode,
    parseSettings,
    SEPARATORS,
    type Settings,
    strength,
} from "@/lib/generator";

const STORAGE_KEY = "password-generator:settings";
const HISTORY_SIZE = 5;

const MODES: { id: Mode; label: string }[] = [
    { id: "password", label: "Wachtwoord" },
    { id: "passphrase", label: "Wachtzin" },
    { id: "pin", label: "Pincode" },
];

const CLASS_LABELS: Record<CharacterClass, string> = {
    lowercase: "Kleine letters",
    uppercase: "Hoofdletters",
    numbers: "Cijfers",
    symbols: "Symbolen",
};

const SEPARATOR_LABELS: Record<string, string> = { "-": "Streepje", ".": "Punt", _: "Underscore", " ": "Spatie" };

const STRENGTH_COLORS = ["", "bg-red-500", "bg-orange-500", "bg-yellow-400", "bg-accent"];

function loadSettings(): Settings {
    try {
        return parseSettings(localStorage.getItem(STORAGE_KEY));
    } catch {
        return parseSettings(null);
    }
}

export default function Generator() {
    const [settings, setSettings] = useState(loadSettings);
    const [value, setValue] = useState(() => generate(settings));
    const [copied, setCopied] = useState(false);
    const [history, setHistory] = useState<string[]>([]);

    const bits = entropyBits(settings);
    const { label, level } = strength(bits);

    useEffect(() => {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
        } catch {
            // Storage can be unavailable (private mode); the settings then simply don't persist.
        }
    }, [settings]);

    useEffect(() => {
        if (!copied) return;
        const timer = setTimeout(() => setCopied(false), 2000);

        return () => clearTimeout(timer);
    }, [copied]);

    const apply = (next: Settings) => {
        setSettings(next);
        setValue(generate(next));
        setCopied(false);
    };

    const regenerate = () => apply(settings);

    const patch = <M extends Mode>(mode: M, changes: Partial<Settings[M]>) =>
        apply({ ...settings, [mode]: { ...settings[mode], ...changes } });

    const copy = async (text: string) => {
        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            setHistory((previous) => [text, ...previous.filter((item) => item !== text)].slice(0, HISTORY_SIZE));
        } catch (error) {
            console.error("Copy failed", error);
        }
    };

    const enabledClasses = CHARACTER_CLASSES.filter((name) => settings.password[name]);

    return (
        <div className="space-y-6">
            {/* Mode */}
            <div role="tablist" aria-label="Soort" className="grid grid-cols-3 gap-1 rounded-2xl bg-zinc-950 p-1 border border-zinc-800">
                {MODES.map(({ id, label }) => (
                    <button
                        key={id}
                        role="tab"
                        aria-selected={settings.mode === id}
                        onClick={() => apply({ ...settings, mode: id })}
                        className={`rounded-xl px-1 py-3 min-h-11 text-xs min-[380px]:text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                            settings.mode === id ? "bg-secondary text-zinc-950" : "text-zinc-400 hover:text-zinc-100"
                        }`}
                    >
                        {label}
                    </button>
                ))}
            </div>

            {/* Result */}
            <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 sm:p-5">
                <output aria-live="polite" className="block min-h-14 font-mono text-lg sm:text-xl leading-relaxed break-all text-zinc-100 selection:bg-secondary/30">
                    {[...value].map((char, index) => (
                        <span key={index} className={/\d/.test(char) ? "text-secondary" : /[^\p{L}\s]/u.test(char) ? "text-primary" : undefined}>
                            {char}
                        </span>
                    ))}
                </output>

                <div className="mt-4 grid grid-cols-[1fr_auto] gap-2">
                    <button
                        onClick={() => copy(value)}
                        className="rounded-xl bg-accent px-4 py-3 text-sm font-bold text-zinc-950 transition-opacity hover:opacity-90 cursor-pointer"
                    >
                        {copied ? "Gekopieerd!" : "Kopiëren"}
                    </button>
                    <button
                        onClick={regenerate}
                        aria-label="Nieuwe genereren"
                        title="Nieuwe genereren"
                        className="rounded-xl border border-zinc-700 px-3.5 text-zinc-300 transition-colors hover:border-zinc-500 hover:text-white cursor-pointer"
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                        </svg>
                    </button>
                </div>
            </div>

            {/* Strength */}
            <div className="space-y-2">
                <div className="flex justify-between text-xs font-bold uppercase tracking-wide">
                    <span className="text-zinc-500">Sterkte</span>
                    <span className={level === 4 ? "text-accent" : "text-zinc-300"}>
                        {label} · {Math.round(bits)} bits
                    </span>
                </div>
                <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
                    {[1, 2, 3, 4].map((step) => (
                        <div key={step} className={`h-1.5 rounded-full transition-colors duration-300 ${step <= level ? STRENGTH_COLORS[level] : "bg-zinc-800"}`} />
                    ))}
                </div>
                <p className="text-xs text-zinc-500">
                    Geschatte kraaktijd: <span className="text-zinc-300">{crackTime(bits)}</span>
                </p>
            </div>

            {/* Options */}
            {settings.mode === "password" && (
                <>
                    <Slider
                        label="Lengte"
                        value={settings.password.length}
                        {...LIMITS.password}
                        onChange={(length) => patch("password", { length })}
                    />
                    <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2 sm:gap-3">
                        {CHARACTER_CLASSES.map((name) => (
                            <Toggle
                                key={name}
                                label={CLASS_LABELS[name]}
                                checked={settings.password[name]}
                                // The last enabled class cannot be switched off.
                                disabled={settings.password[name] && enabledClasses.length === 1}
                                onChange={(checked) => patch("password", { [name]: checked })}
                            />
                        ))}
                        <div className="min-[360px]:col-span-2">
                            <Toggle
                                label="Lastig leesbare tekens vermijden (i, l, 1, I, o, O, 0)"
                                checked={settings.password.excludeAmbiguous}
                                onChange={(excludeAmbiguous) => patch("password", { excludeAmbiguous })}
                            />
                        </div>
                    </div>
                </>
            )}

            {settings.mode === "passphrase" && (
                <>
                    <Slider
                        label="Aantal woorden"
                        value={settings.passphrase.words}
                        {...LIMITS.passphrase}
                        onChange={(words) => patch("passphrase", { words })}
                    />
                    <fieldset>
                        <legend className="text-sm font-medium text-zinc-400 mb-2">Scheidingsteken</legend>
                        <div className="grid grid-cols-2 min-[380px]:grid-cols-4 gap-2">
                            {SEPARATORS.map((separator) => (
                                <button
                                    key={separator}
                                    aria-pressed={settings.passphrase.separator === separator}
                                    onClick={() => patch("passphrase", { separator })}
                                    className={`rounded-xl border px-2 py-3 min-h-11 text-xs font-medium transition-colors cursor-pointer ${
                                        settings.passphrase.separator === separator
                                            ? "border-secondary text-secondary bg-secondary/10"
                                            : "border-zinc-800 text-zinc-400 hover:text-zinc-200"
                                    }`}
                                >
                                    {SEPARATOR_LABELS[separator]}
                                </button>
                            ))}
                        </div>
                    </fieldset>
                    <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2 sm:gap-3">
                        <Toggle
                            label="Hoofdletters"
                            checked={settings.passphrase.capitalize}
                            onChange={(capitalize) => patch("passphrase", { capitalize })}
                        />
                        <Toggle
                            label="Cijfer toevoegen"
                            checked={settings.passphrase.includeNumber}
                            onChange={(includeNumber) => patch("passphrase", { includeNumber })}
                        />
                    </div>
                    <p className="text-xs text-zinc-500">
                        Een wachtzin bestaat uit willekeurige Engelse woorden: makkelijker te onthouden en over te typen dan losse tekens.
                    </p>
                </>
            )}

            {settings.mode === "pin" && (
                <Slider label="Aantal cijfers" value={settings.pin.length} {...LIMITS.pin} onChange={(length) => patch("pin", { length })} />
            )}

            {/* Recently copied */}
            {history.length > 0 && (
                <div>
                    <div className="flex justify-between items-center mb-2">
                        <h2 className="text-sm font-medium text-zinc-400">Recent gekopieerd</h2>
                        <button onClick={() => setHistory([])} className="-my-2 -mr-2 p-2 text-xs text-zinc-500 hover:text-zinc-200 cursor-pointer">
                            Wissen
                        </button>
                    </div>
                    <ul className="space-y-1.5">
                        {history.map((item) => (
                            <li key={item} className="flex items-center justify-between gap-3 rounded-xl bg-zinc-950/50 border border-zinc-800 px-3 py-2">
                                <span className="font-mono text-xs text-zinc-300 truncate">{item}</span>
                                <button onClick={() => copy(item)} className="shrink-0 -my-2 -mr-2 p-2 text-xs font-bold text-secondary hover:text-white cursor-pointer">
                                    Kopieer
                                </button>
                            </li>
                        ))}
                    </ul>
                    <p className="mt-2 text-xs text-zinc-600">Alleen zichtbaar tot u deze pagina sluit; er wordt niets opgeslagen.</p>
                </div>
            )}
        </div>
    );
}

function Slider({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (value: number) => void }) {
    return (
        <label className="block space-y-3">
            <span className="flex justify-between items-center">
                <span className="text-sm font-medium text-zinc-400">{label}</span>
                <span className="text-lg font-mono font-bold text-primary bg-primary/10 px-3 py-0.5 rounded-full border border-primary/20">{value}</span>
            </span>
            <input
                type="range"
                min={min}
                max={max}
                value={value}
                onChange={(event) => onChange(Number(event.target.value))}
                className="w-full h-6 cursor-pointer accent-secondary"
            />
        </label>
    );
}

function Toggle({ label, checked, disabled, onChange }: { label: string; checked: boolean; disabled?: boolean; onChange: (checked: boolean) => void }) {
    return (
        <label
            className={`flex items-center gap-3 p-3 min-h-11 min-w-0 rounded-xl bg-zinc-950/50 border border-zinc-800 transition-colors ${
                disabled ? "opacity-60" : "cursor-pointer hover:bg-zinc-800/50"
            }`}
        >
            <input
                type="checkbox"
                checked={checked}
                disabled={disabled}
                onChange={(event) => onChange(event.target.checked)}
                className="w-4 h-4 shrink-0 accent-secondary"
            />
            <span className="min-w-0 text-xs font-medium text-zinc-300">{label}</span>
        </label>
    );
}
