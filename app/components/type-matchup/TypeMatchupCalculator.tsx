"use client";
// Interactive Pokémon Type Matchup calculator using PokeAPI `/type/{name}` damage relations.


// ==============================
// Imports
// ==============================

import { useEffect, useMemo, useState } from "react";
import { getTypeStyle } from "../pokedex/typeStyles";
import { fetchAbilitiesForTypes } from "./api";
import type { PokemonTypeInfo } from "./types";


// ==============================
// Types
// ==============================

interface MultiplierBucket
{
    multiplier: number;
    label: string;
    description: string;
    badgeClass: string;
    types: PokemonTypeInfo[];
}

interface AbilityTypeEffect
{
    immunities?: string[];
    typeMultipliers?: Record<string, number>;
    superEffectiveMultiplier?: number;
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

const ABILITY_TYPE_EFFECTS: Record<string, AbilityTypeEffect> = {
    "dry-skin":         { immunities: ["water"], typeMultipliers: { fire: 1.25 }, },
    "earth-eater":      { immunities: ["ground"] },
    "flash-fire":       { immunities: ["fire"] },
    "heatproof":        { typeMultipliers: { fire: 0.5 } },
    "levitate":         { immunities: ["ground"] },
    "lightning-rod":    { immunities: ["electric"] },
    "motor-drive":      { immunities: ["electric"] },
    "prism-armor":      { superEffectiveMultiplier: 0.75 },
    "purifying-salt":   { typeMultipliers: { ghost: 0.5 } },
    "sap-sipper":       { immunities: ["grass"] },
    "solid-rock":       { superEffectiveMultiplier: 0.75 },
    "storm-drain":      { immunities: ["water"] },
    "thick-fat":        { typeMultipliers: { fire: 0.5, ice: 0.5 } },
    "volt-absorb":      { immunities: ["electric"] },
    "water-absorb":     { immunities: ["water"] },
    "water-bubble":     { typeMultipliers: { fire: 0.5 } },
    "well-baked-body":  { immunities: ["fire"] },
};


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
    secondary: PokemonTypeInfo | null,
    abilityName: string
): MultiplierBucket[]
{
    const abilityEffect = ABILITY_TYPE_EFFECTS[abilityName];
    const grouped = new Map<number, PokemonTypeInfo[]>();

    for (const attacker of allTypes)
    {
        const m1 = getSingleDefenseMultiplier(primary, attacker.name);
        const m2 = secondary ? getSingleDefenseMultiplier(secondary, attacker.name) : 1;
        let total = m1 * m2;

        if (abilityEffect?.immunities?.includes(attacker.name))
            total = 0;
        else
        {
            total *= abilityEffect?.typeMultipliers?.[attacker.name] ?? 1;
            if (total > 1 && abilityEffect?.superEffectiveMultiplier)
                total *= abilityEffect.superEffectiveMultiplier;
        }

        const list = grouped.get(total) ?? [];
        list.push(attacker);
        grouped.set(total, list);
    }

    return [...grouped.entries()]
        .sort(([a], [b]) => {
            const order = (multiplier: number) => {
                if (multiplier > 1)
                    return [0, -multiplier];
                if (multiplier === 0.5)
                    return [1, 0];
                if (multiplier === 0.25)
                    return [2, 0];
                if (multiplier > 0 && multiplier < 1)
                    return [3, -multiplier];
                if (multiplier === 0)
                    return [4, 0];
                return [5, 0];
            };
            const [groupA, valueA] = order(a);
            const [groupB, valueB] = order(b);
            return groupA - groupB || valueA - valueB;
        })
        .map(([multiplier, matchedTypes]) => {
            const standardMeta = DEFENSE_BUCKET_META.find((meta) => meta.multiplier === multiplier);
            const formattedMultiplier = Number(multiplier.toFixed(2)).toString();
            return {
                multiplier,
                label: standardMeta?.label ?? `${formattedMultiplier}×`,
                description: standardMeta?.description ?? (
                    multiplier > 1 ? "Weak" : multiplier === 0 ? "Immune" : "Resistant"
                ),
                badgeClass: standardMeta?.badgeClass
                    ?? (multiplier > 1 ? "bg-orange-500 text-white" : "bg-emerald-600 text-white"),
                types: matchedTypes,
            };
        });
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

function buildMatchupUrl(
    primaryType: PokemonTypeInfo | null,
    secondaryType: PokemonTypeInfo | null,
    ability: string,
    teraType: PokemonTypeInfo | null
): URL
{
    const url = new URL(window.location.href);
    
    const params = new URLSearchParams();
    if (primaryType)
        params.set("primary", primaryType.name);
    if (secondaryType)
        params.set("secondary", secondaryType.name);
    if (ability)
        params.set("ability", ability);
    if (teraType)
        params.set("tera", teraType.name);

    url.hash = params.toString();
    return url;
}


// ==============================
// Subcomponents
// ==============================

// Renders a styled Pokémon type pill.
function TypeBadge({ typeName, onClick }: { typeName: string; onClick?: () => void })
{
    const style = getTypeStyle(typeName);
    const sharedClass = "inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold capitalize";

    if (onClick)
        return (<button
            type="button"
            onClick={onClick}
            style={{ backgroundColor: style.badgeBg, color: style.badgeText }}
            className={`${sharedClass} cursor-pointer transition-transform duration-100 hover:scale-105`}>
            {typeName}
        </button>);

    return (<span
        style={{ backgroundColor: style.badgeBg, color: style.badgeText }}
        className={sharedClass}>
        {typeName}
    </span>);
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
    const [primaryName,   setPrimaryName]   = useState<string>("");
    const [secondaryName, setSecondaryName] = useState<string>("");
    const [abilityName,   setAbilityName]   = useState<string>("");
    const [teraTypeName,  setTeraTypeName]  = useState<string>("");
    const [urlInitialized, setUrlInitialized] = useState(false);
    const [copyStatus, setCopyStatus] = useState("");
    const [abilityOptions, setAbilityOptions] = useState<{
        typeKey: string;
        abilities: string[];
        error: string | null;
    }>({ typeKey: "", abilities: [], error: null });

    const typeByName = useMemo(
        () => new Map(types.map((t) => [t.name, t])),
        [types]
    );

    const primaryType = primaryName
        ? (typeByName.get(primaryName) ?? null)
        : null;
    const secondaryType = (primaryType && secondaryName && secondaryName !== primaryType.name)
        ? (typeByName.get(secondaryName) ?? null)
        : null;
    const teraType = teraTypeName ? (typeByName.get(teraTypeName) ?? null) : null;
    const defensivePrimaryType = teraType ?? primaryType;
    const defensiveSecondaryType = teraType ? null : secondaryType;
    const selectedTypeKey = [primaryType?.name, secondaryType?.name].filter(Boolean).join(",");
    const availableAbilities = abilityOptions.typeKey === selectedTypeKey
        ? abilityOptions.abilities
        : [];
    const abilitiesLoading = Boolean(selectedTypeKey) && abilityOptions.typeKey !== selectedTypeKey;
    const abilitiesError = abilityOptions.typeKey === selectedTypeKey ? abilityOptions.error : null;
    const selectedAbility = availableAbilities.includes(abilityName) ? abilityName : "";
    const hasModeledAbilityEffect = Boolean(ABILITY_TYPE_EFFECTS[selectedAbility]);

    useEffect(() => {
        function syncFromUrl()
        {
            const params = new URLSearchParams(window.location.hash.slice(1));
            const primary = params.get("primary") ?? "";
            const secondary = params.get("secondary") ?? "";
            const tera = params.get("tera") ?? "";

            setPrimaryName(typeByName.has(primary) ? primary : "");
            setSecondaryName(
                typeByName.has(primary) && secondary !== primary && typeByName.has(secondary)
                    ? secondary
                    : ""
            );
            setAbilityName(params.get("ability") ?? "");
            setTeraTypeName(typeByName.has(tera) ? tera : "");
            setUrlInitialized(true);
        }

        syncFromUrl();
        window.addEventListener("hashchange", syncFromUrl);
        return () => window.removeEventListener("hashchange", syncFromUrl);
    }, [typeByName]);

    useEffect(() => {
        const controller = new AbortController();
        if (!selectedTypeKey)
            return () => controller.abort();

        async function loadAbilities()
        {
            try
            {
                const abilities = await fetchAbilitiesForTypes(
                    selectedTypeKey.split(","),
                    controller.signal
                );
                if (controller.signal.aborted)
                    return;

                setAbilityOptions({
                    typeKey: selectedTypeKey,
                    abilities,
                    error: null,
                });
                setAbilityName((current) => abilities.includes(current) ? current : "");
            }
            catch (err)
            {
                if (!controller.signal.aborted)
                    setAbilityOptions({
                        typeKey: selectedTypeKey,
                        abilities: [],
                        error: err instanceof Error ? err.message : "Failed to load abilities",
                    });
            }
        }

        void loadAbilities();
        return () => controller.abort();
    }, [selectedTypeKey]);

    useEffect(() => {
        if (!urlInitialized || abilitiesLoading)
            return;

        const url = buildMatchupUrl(primaryType, secondaryType, selectedAbility, teraType);
        window.history.replaceState(null, "", url);
    }, [
        abilitiesLoading,
        primaryType,
        secondaryType,
        selectedAbility,
        teraType,
        urlInitialized,
    ]);

    useEffect(() => {
        if (!copyStatus)
            return;
        const timeout = window.setTimeout(() => setCopyStatus(""), 3000);
        return () => window.clearTimeout(timeout);
    }, [copyStatus]);

    const defenseBuckets = useMemo(() => {
        if (!defensivePrimaryType)
            return [];
        return buildDefenseBuckets(types, defensivePrimaryType, defensiveSecondaryType, selectedAbility);
    }, [types, defensivePrimaryType, defensiveSecondaryType, selectedAbility]);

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

    if (types.length === 0)
        return <p className="p-4 text-center text-sm opacity-70">No Pokémon types available.</p>;

    function handleSwapTypes()
    {
        if (!primaryType || !secondaryType)
            return;
        const prevPrimary = primaryType.name;
        setPrimaryName(secondaryType.name);
        setSecondaryName(prevPrimary);
    }

    function handleClearTypes()
    {
        setPrimaryName("");
        setSecondaryName("");
    }

    function handleTypePillClick(typeName: string)
    {
        // Clicking the primary pill removes it and promotes any secondary type to primary.
        if (primaryType && typeName === primaryType.name)
        {
            setPrimaryName(secondaryType?.name ?? "");
            setSecondaryName("");
            return;
        }

        // Clicking the secondary pill removes it.
        if (secondaryType && typeName === secondaryType.name)
        {
            setSecondaryName("");
            return;
        }

        // When 2 are selected, clicks on other pills do nothing.
        if (primaryType && secondaryType)
            return;

        // When 0 are selected, clicked pill becomes Primary.
        if (!primaryType)
        {
            setPrimaryName(typeName);
            return;
        }

        // When 1 is selected, clicked pill becomes Secondary.
        setSecondaryName(typeName);
    }

    async function copyMatchupLink()
    {
        try {
            const ability = abilitiesLoading ? abilityName : selectedAbility;
            const url = buildMatchupUrl(primaryType, secondaryType, ability, teraType);
            await navigator.clipboard.writeText(url.toString());
            setCopyStatus("Link copied.");
        } catch {
            setCopyStatus("Could not copy link. Check clipboard permissions.");
        }
    }

    const primaryStyle = primaryType ? getTypeStyle(primaryType.name) : null;
    const isTwoSelected = Boolean(primaryType && secondaryType);

    return (
        <div className={`mx-auto flex w-full max-w-5xl flex-col gap-6 py-4 ${className}`.trim()}>
            {/* Header & Type Pill Selector */}
            <section
                style={primaryStyle ? { backgroundColor: primaryStyle.cardBg } : undefined}
                className={`flex flex-col gap-4 rounded-2xl border border-neutral-200 p-4 sm:p-6 dark:border-neutral-800 ${
                    primaryStyle ? "" : "bg-neutral-50/70 dark:bg-neutral-900/60"
                }`.trim()}>
                <div className="flex flex-col gap-1">
                    <h1 className="text-xl font-bold sm:text-2xl">Type Matchup</h1>
                </div>

                {/* Selected Summary & Slot Controls */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold opacity-70">Your Pokémon:</span>
                        {primaryType ? (
                            <>
                                <TypeBadge
                                    typeName={primaryType.name}
                                    onClick={() => handleTypePillClick(primaryType.name)}
                                />
                                {secondaryType && (
                                    <>
                                        <span className="text-xs opacity-50">/</span>
                                        <TypeBadge
                                            typeName={secondaryType.name}
                                            onClick={() => handleTypePillClick(secondaryType.name)}
                                        />
                                    </>
                                )}
                            </>
                        ) : (
                            <span className="text-xs opacity-60">(select a type or two below)</span>
                        )}
                    </div>

                    {primaryType && (
                        <div className="flex items-center gap-2">
                            {secondaryType && (
                                <>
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
                                </>
                            )}
                            <button
                                type="button"
                                onClick={handleClearTypes}
                                className="cursor-pointer rounded-lg border border-neutral-300 bg-white/80 px-2.5 py-1 text-xs font-semibold transition-colors hover:bg-white dark:border-neutral-700 dark:bg-neutral-900/80 dark:hover:bg-neutral-900">
                                Clear
                            </button>
                            <button
                                type="button"
                                onClick={copyMatchupLink}
                                className="cursor-pointer rounded-lg border border-neutral-300 bg-white/80 px-2.5 py-1 text-xs font-semibold transition-colors hover:bg-white dark:border-neutral-700 dark:bg-neutral-900/80 dark:hover:bg-neutral-900">
                                Copy link
                            </button>
                        </div>
                    )}
                </div>
                {copyStatus && (
                    <p role="status" className="text-xs opacity-70">
                        {copyStatus}
                    </p>
                )}

                {/* Type Pills */}
                <div className="flex flex-wrap gap-1.5 border-t border-neutral-200/70 pt-3 dark:border-neutral-800/70">
                    {types.map((t) => {
                        const style = getTypeStyle(t.name);
                        const isPrimary = t.name === primaryType?.name;
                        const isSecondary = t.name === secondaryType?.name;
                        const isSelected = isPrimary || isSecondary;
                        const isGreyedOut = isTwoSelected && !isSelected;

                        return (
                            <button
                                key={t.name}
                                type="button"
                                disabled={isGreyedOut}
                                onClick={() => handleTypePillClick(t.name)}
                                style={{ backgroundColor: style.badgeBg, color: style.badgeText }}
                                className={`rounded-full px-3 py-1 text-xs font-semibold capitalize transition-transform duration-100 ${
                                    isGreyedOut
                                        ? "cursor-not-allowed opacity-35 grayscale"
                                        : "cursor-pointer hover:scale-105"
                                } ${
                                    isSelected
                                        ? "ring-2 ring-neutral-900 ring-offset-2 dark:ring-white dark:ring-offset-neutral-950"
                                        : ""
                                }`.trim()}>
                                {t.name}
                            </button>
                        );
                    })}
                </div>

                <div className="grid grid-cols-1 gap-3 border-t border-neutral-200/70 pt-3 sm:grid-cols-2 dark:border-neutral-800/70">
                    <label className="flex flex-col gap-1.5 text-xs font-semibold">
                        Ability
                        <select
                            value={selectedAbility}
                            onChange={(event) => setAbilityName(event.target.value)}
                            disabled={!primaryType || abilitiesLoading || availableAbilities.length === 0}
                            className="w-full rounded-lg border border-neutral-300 bg-white/80 px-3 py-2 text-sm font-normal capitalize dark:border-neutral-700 dark:bg-neutral-900/80">
                            <option value="">
                                {abilitiesLoading
                                    ? "Loading abilities..."
                                    : !primaryType
                                        ? "Select a type first"
                                        : availableAbilities.length === 0
                                            ? "No abilities available"
                                            : "No ability selected"}
                            </option>
                            {availableAbilities.map((ability) => (
                                <option key={ability} value={ability}>
                                    {ability.replace(/-/g, " ")}
                                </option>
                            ))}
                        </select>
                    </label>
                    <label className="flex flex-col gap-1.5 text-xs font-semibold">
                        Tera Type
                        <select
                            value={teraTypeName}
                            onChange={(event) => setTeraTypeName(event.target.value)}
                            className="w-full rounded-lg border border-neutral-300 bg-white/80 px-3 py-2 text-sm font-normal capitalize dark:border-neutral-700 dark:bg-neutral-900/80">
                            <option value="">No Tera Type</option>
                            {types.map((type) => (
                                <option key={type.name} value={type.name}>{type.name}</option>
                            ))}
                        </select>
                    </label>
                </div>
                <p className="text-xs opacity-60">
                    Tera Type replaces your defensive typing.&nbsp;
                    <u><a
                        target="_blank"
                        href="https://www.reddit.com/r/PokemonScarletViolet/s/hTh4garMAd">How does it work?</a></u>
                </p>
                {abilitiesError && (
                    <p role="alert" className="text-xs text-red-600">
                        Unable to load abilities: {abilitiesError}
                    </p>
                )}
            </section>

            {primaryType ? (
                <>
                    {/* Defensive Matchups */}
                    <section className="flex flex-col gap-3">
                        <div className="flex flex-col gap-0.5 px-1">
                            <h2 className="text-lg font-bold">Defense</h2>
                            {teraType && (
                                <p className="text-xs opacity-70">
                                    Defending as {teraType.name} while Terastallized
                                </p>
                            )}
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
                </>
            ) : (
                <p className="rounded-2xl border border-dashed border-neutral-300 p-8 text-center text-sm opacity-70 dark:border-neutral-700">
                    Click one or two types to view defensive and offensive matchups!
                </p>
            )}
        </div>
    );
}
