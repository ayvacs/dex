"use client";
// Interactive Pokémon Type Matchup calculator using PokeAPI `/type/{name}` damage relations.


// ==============================
// Imports
// ==============================

import { useMemo, useState } from "react";
import { getTypeStyle } from "../pokedex/typeStyles";
import type { PokemonTypeInfo } from "./types";


// ==============================
// Types
// ==============================

type ActiveSlot = "primary" | "secondary";

interface MultiplierBucket
{
    multiplier: number;
    label: string;
    description: string;
    badgeClass: string;
    types: PokemonTypeInfo[];
}


// ==============================
// Constants
// ==============================

const DEFENSE_BUCKET_META: Array<{
    multiplier: number;
    label: string;
    description: string;
    badgeClass: string;
}> = [
    {
        multiplier: 4,
        label: "4×",
        description: "Super Weak",
        badgeClass: "bg-red-600 text-white",
    },
    {
        multiplier: 2,
        label: "2×",
        description: "Weak",
        badgeClass: "bg-orange-500 text-white",
    },
    {
        multiplier: 0.5,
        label: "0.5×",
        description: "Resistant",
        badgeClass: "bg-emerald-600 text-white",
    },
    {
        multiplier: 0.25,
        label: "0.25×",
        description: "Double Resistant",
        badgeClass: "bg-teal-600 text-white",
    },
    {
        multiplier: 0,
        label: "0×",
        description: "Immune",
        badgeClass: "bg-neutral-700 text-white dark:bg-neutral-600",
    },
    {
        multiplier: 1,
        label: "1×",
        description: "Neutral",
        badgeClass: "bg-neutral-200 text-neutral-800 dark:bg-neutral-800 dark:text-neutral-200",
    },
];

const OFFENSE_BUCKET_META: Array<{
    multiplier: number;
    label: string;
    description: string;
    badgeClass: string;
}> = [
    {
        multiplier: 2,
        label: "2×",
        description: "Super Effective",
        badgeClass: "bg-emerald-600 text-white",
    },
    {
        multiplier: 0.5,
        label: "0.5×",
        description: "Not Very Effective",
        badgeClass: "bg-orange-500 text-white",
    },
    {
        multiplier: 0,
        label: "0×",
        description: "No Effect",
        badgeClass: "bg-neutral-700 text-white dark:bg-neutral-600",
    },
    {
        multiplier: 1,
        label: "1×",
        description: "Normal Effectiveness",
        badgeClass: "bg-neutral-200 text-neutral-800 dark:bg-neutral-800 dark:text-neutral-200",
    },
];


// ==============================
// Helpers
// ==============================

// Computes the single-type defensive multiplier when hit by `attackerName`.
function getSingleDefenseMultiplier(defender: PokemonTypeInfo, attackerName: string): number
{
    if (defender.damageRelations.noDamageFrom.includes(attackerName))
        return 0;
    if (defender.damageRelations.doubleDamageFrom.includes(attackerName))
        return 2;
    if (defender.damageRelations.halfDamageFrom.includes(attackerName))
        return 0.5;
    return 1;
}

// Computes the single-type offensive multiplier when attacking `defenderName`.
function getSingleOffenseMultiplier(attacker: PokemonTypeInfo, defenderName: string): number
{
    if (attacker.damageRelations.noDamageTo.includes(defenderName))
        return 0;
    if (attacker.damageRelations.doubleDamageTo.includes(defenderName))
        return 2;
    if (attacker.damageRelations.halfDamageTo.includes(defenderName))
        return 0.5;
    return 1;
}

// Groups all types into defensive multiplier buckets for the selected primary + optional secondary type.
function buildDefenseBuckets(
    allTypes: PokemonTypeInfo[],
    primary: PokemonTypeInfo,
    secondary: PokemonTypeInfo | null
): MultiplierBucket[]
{
    const grouped = new Map<number, PokemonTypeInfo[]>();
    for (const meta of DEFENSE_BUCKET_META)
        grouped.set(meta.multiplier, []);

    for (const attacker of allTypes)
    {
        const m1 = getSingleDefenseMultiplier(primary, attacker.name);
        const m2 = secondary ? getSingleDefenseMultiplier(secondary, attacker.name) : 1;
        const total = m1 * m2;
        const list = grouped.get(total);
        if (list)
            list.push(attacker);
    }

    return DEFENSE_BUCKET_META
        .map((meta) => ({
            ...meta,
            types: grouped.get(meta.multiplier) ?? [],
        }))
        .filter((bucket) => bucket.types.length > 0);
}

// Groups all types into offensive multiplier buckets for a single attacking type.
function buildOffenseBuckets(
    allTypes: PokemonTypeInfo[],
    attacker: PokemonTypeInfo
): MultiplierBucket[]
{
    const grouped = new Map<number, PokemonTypeInfo[]>();
    for (const meta of OFFENSE_BUCKET_META)
        grouped.set(meta.multiplier, []);

    for (const defender of allTypes)
    {
        const mult = getSingleOffenseMultiplier(attacker, defender.name);
        const list = grouped.get(mult);
        if (list)
            list.push(defender);
    }

    return OFFENSE_BUCKET_META
        .map((meta) => ({
            ...meta,
            types: grouped.get(meta.multiplier) ?? [],
        }))
        .filter((bucket) => bucket.types.length > 0);
}


// ==============================
// Subcomponents
// ==============================

// Renders a styled Pokémon type pill.
function TypeBadge({ typeName }: { typeName: string })
{
    const style = getTypeStyle(typeName);
    return (
        <span
            style={{ backgroundColor: style.badgeBg, color: style.badgeText }}
            className="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold capitalize">
            {typeName}
        </span>
    );
}

// Renders a list of multiplier buckets (used for both Defense and Offense sections).
function MultiplierBucketList({ buckets }: { buckets: MultiplierBucket[] })
{
    return (
        <div className="flex flex-col gap-3">
            {buckets.map((bucket) => (
                <div
                    key={bucket.label}
                    className="flex flex-col gap-2 rounded-xl border border-neutral-200 bg-neutral-50/70 p-3 sm:flex-row sm:items-center sm:gap-4 dark:border-neutral-800 dark:bg-neutral-900/60">
                    <div className="flex shrink-0 items-center gap-2 sm:w-44">
                        <span
                            className={`inline-flex min-w-13 items-center justify-center rounded-lg px-2.5 py-1 text-xs font-bold ${bucket.badgeClass}`}>
                            {bucket.label}
                        </span>
                        <span className="text-xs font-semibold opacity-75">
                            {bucket.description}
                        </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                        {bucket.types.map((t) => (
                            <TypeBadge key={t.name} typeName={t.name} />
                        ))}
                    </div>
                </div>
            ))}
        </div>
    );
}


// ==============================
// Component Definition
// ==============================

// Interactive Type Matchup calculator for single-type or dual-type Pokémon.
export function TypeMatchupCalculator({
    types,
    className = "",
}: {
    types: PokemonTypeInfo[];
    className?: string;
})
{
    const defaultPrimary = types.find((t) => t.name === "fire")?.name ?? types[0]?.name ?? "";
    const [primaryName, setPrimaryName] = useState<string>(defaultPrimary);
    const [secondaryName, setSecondaryName] = useState<string>("");
    const [activeSlot, setActiveSlot] = useState<ActiveSlot>("primary");

    const typeByName = useMemo(
        () => new Map(types.map((t) => [t.name, t])),
        [types]
    );

    const primaryType = typeByName.get(primaryName) ?? types[0] ?? null;
    const secondaryType = secondaryName && secondaryName !== primaryName
        ? (typeByName.get(secondaryName) ?? null)
        : null;

    const defenseBuckets = useMemo(() => {
        if (!primaryType)
            return [];
        return buildDefenseBuckets(types, primaryType, secondaryType);
    }, [types, primaryType, secondaryType]);

    const primaryOffenseBuckets = useMemo(() => {
        if (!primaryType)
            return [];
        return buildOffenseBuckets(types, primaryType);
    }, [types, primaryType]);

    const secondaryOffenseBuckets = useMemo(() => {
        if (!secondaryType)
            return [];
        return buildOffenseBuckets(types, secondaryType);
    }, [types, secondaryType]);

    if (!primaryType)
        return <p className="p-4 text-center text-sm opacity-70">No Pokémon types available.</p>;

    function handlePrimaryChange(nextName: string)
    {
        setPrimaryName(nextName);
        if (nextName === secondaryName)
            setSecondaryName("");
    }

    function handleSecondaryChange(nextName: string)
    {
        if (nextName === primaryName)
            return;
        setSecondaryName(nextName);
    }

    function handleSwapTypes()
    {
        if (!secondaryType)
            return;
        const prevPrimary = primaryType.name;
        setPrimaryName(secondaryType.name);
        setSecondaryName(prevPrimary);
    }

    function handleQuickPick(typeName: string)
    {
        if (activeSlot === "primary") {
            handlePrimaryChange(typeName);
            return;
        }
        if (typeName === secondaryName) {
            setSecondaryName("");
            return;
        }
        if (typeName === primaryName)
            return;
        setSecondaryName(typeName);
    }

    const primaryStyle = getTypeStyle(primaryType.name);

    return (
        <div className={`mx-auto flex w-full max-w-5xl flex-col gap-6 py-4 ${className}`.trim()}>
            {/* Header & Input Controls */}
            <section
                style={{ backgroundColor: primaryStyle.cardBg }}
                className="flex flex-col gap-4 rounded-2xl border border-neutral-200 p-4 sm:p-6 dark:border-neutral-800">
                <div className="flex flex-col gap-1">
                    <h1 className="text-xl font-bold sm:text-2xl">Type Matchup</h1>
                </div>

                {/* Dropdown Inputs */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <label className="flex flex-col gap-1.5">
                        <span className="text-xs font-semibold uppercase tracking-wide opacity-75">
                            Primary Type
                        </span>
                        <select
                            aria-label="Primary Type"
                            value={primaryType.name}
                            onChange={(e) => handlePrimaryChange(e.target.value)}
                            className="rounded-xl border border-neutral-300 bg-white px-3 py-2 text-sm font-medium capitalize focus-visible:outline-2 focus-visible:outline-offset-2 dark:border-neutral-700 dark:bg-neutral-900">
                            {types.map((t) => (
                                <option key={t.name} value={t.name} className="capitalize">
                                    {t.name}
                                </option>
                            ))}
                        </select>
                    </label>

                    <label className="flex flex-col gap-1.5">
                        <span className="text-xs font-semibold uppercase tracking-wide opacity-75">
                            Secondary Type (Optional)
                        </span>
                        <select
                            aria-label="Secondary Type"
                            value={secondaryType?.name ?? ""}
                            onChange={(e) => handleSecondaryChange(e.target.value)}
                            className="rounded-xl border border-neutral-300 bg-white px-3 py-2 text-sm font-medium capitalize focus-visible:outline-2 focus-visible:outline-offset-2 dark:border-neutral-700 dark:bg-neutral-900">
                            <option value="">None (Single Type)</option>
                            {types
                                .filter((t) => t.name !== primaryType.name)
                                .map((t) => (
                                    <option key={t.name} value={t.name} className="capitalize">
                                        {t.name}
                                    </option>
                                ))}
                        </select>
                    </label>
                </div>

                {/* Selected Summary & Slot Controls */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold opacity-70">Your Pokémon:</span>
                        <TypeBadge typeName={primaryType.name} />
                        {secondaryType && (
                            <>
                                <span className="text-xs opacity-50">/</span>
                                <TypeBadge typeName={secondaryType.name} />
                            </>
                        )}
                    </div>

                    {secondaryType && (
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={handleSwapTypes}
                                className="cursor-pointer rounded-lg border border-neutral-300 bg-white/80 px-2.5 py-1 text-xs font-semibold transition-colors hover:bg-white dark:border-neutral-700 dark:bg-neutral-900/80 dark:hover:bg-neutral-900">
                                Swap
                            </button>
                            <button
                                type="button"
                                onClick={() => setSecondaryName("")}
                                className="cursor-pointer rounded-lg border border-neutral-300 bg-white/80 px-2.5 py-1 text-xs font-semibold transition-colors hover:bg-white dark:border-neutral-700 dark:bg-neutral-900/80 dark:hover:bg-neutral-900">
                                Clear Secondary
                            </button>
                        </div>
                    )}
                </div>

                {/* Quick-Pick Type Pills */}
                <div className="flex flex-col gap-2 border-t border-neutral-200/70 pt-3 dark:border-neutral-800/70">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold opacity-70">Quick pick for:</span>
                        <button
                            type="button"
                            onClick={() => setActiveSlot("primary")}
                            className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                                activeSlot === "primary"
                                    ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
                                    : "bg-white/70 text-neutral-700 hover:bg-white dark:bg-neutral-900/70 dark:text-neutral-300"
                            }`}>
                            Primary
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveSlot("secondary")}
                            className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                                activeSlot === "secondary"
                                    ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
                                    : "bg-white/70 text-neutral-700 hover:bg-white dark:bg-neutral-900/70 dark:text-neutral-300"
                            }`}>
                            Secondary
                        </button>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                        {types.map((t) => {
                            const style = getTypeStyle(t.name);
                            const isPrimary = t.name === primaryType.name;
                            const isSecondary = t.name === secondaryType?.name;
                            const isDisabled = activeSlot === "secondary" && isPrimary;

                            return (
                                <button
                                    key={t.name}
                                    type="button"
                                    disabled={isDisabled}
                                    onClick={() => handleQuickPick(t.name)}
                                    style={{ backgroundColor: style.badgeBg, color: style.badgeText }}
                                    className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold capitalize transition-transform duration-100 hover:scale-105 disabled:cursor-not-allowed disabled:opacity-35 ${
                                        isPrimary || isSecondary
                                            ? "ring-2 ring-neutral-900 ring-offset-2 dark:ring-white dark:ring-offset-neutral-950"
                                            : ""
                                    }`}>
                                    {t.name}
                                </button>
                            );
                        })}
                    </div>
                </div>
            </section>

            {/* Defensive Matchups */}
            <section className="flex flex-col gap-3">
                <div className="flex flex-col gap-0.5 px-1">
                    <h2 className="text-lg font-bold">Defense</h2>
                </div>
                <MultiplierBucketList buckets={defenseBuckets} />
            </section>

            {/* Offensive Matchups */}
            <section className="flex flex-col gap-4">
                <div className="flex flex-col gap-0.5 px-1">
                    <h2 className="text-lg font-bold">Offense</h2>
                </div>

                <div className={`grid grid-cols-1 gap-6 ${secondaryType ? "lg:grid-cols-2" : ""}`}>
                    <div className="flex flex-col gap-2">
                        <div className="flex items-center gap-2 px-1">
                            <TypeBadge typeName={primaryType.name} />
                            <span className="text-xs font-semibold opacity-70">Attacking Type</span>
                        </div>
                        <MultiplierBucketList buckets={primaryOffenseBuckets} />
                    </div>

                    {secondaryType && (
                        <div className="flex flex-col gap-2">
                            <div className="flex items-center gap-2 px-1">
                                <TypeBadge typeName={secondaryType.name} />
                                <span className="text-xs font-semibold opacity-70">Attacking Type</span>
                            </div>
                            <MultiplierBucketList buckets={secondaryOffenseBuckets} />
                        </div>
                    )}
                </div>
            </section>
        </div>
    );
}
