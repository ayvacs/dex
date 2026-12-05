"use client";
// Renders the Pokédex grid and manages the selected Pokémon popup card


// ==============================
// Imports
// ==============================

import { useEffect, useState } from "react";
import { PokemonDetailModal } from "./PokemonDetailModal";
import { PokemonSprite } from "./PokemonSprite";
import { getTypeStyle } from "./typeStyles";
import type { GenerationSection, PokemonItem } from "./types";


// ==============================
// Subcomponents
// ==============================

// Build and return a type badge.
function TypeBadge({ typeName }: { typeName: string })
{
    const style = getTypeStyle(typeName);
    return (<span
        key={typeName}
        style={{ backgroundColor: style.badgeBg, color: style.badgeText }}
        className="rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize">
            {typeName}
    </span>);
}

// Build the card popup, return a button that enables it.
function PokemonCard({ item, onClick }: { item: PokemonItem; onClick: () => void })
{
    const primaryStyle = getTypeStyle(item.types[0]);

    return (<button
        type="button"
        onClick={onClick}
        style={{ backgroundColor: primaryStyle.cardBg }}
        className="flex w-full min-w-0 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl p-2 transition-transform duration-150 hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-offset-2 sm:p-3">

            {/* Give it a dex number */}
            <span className="text-xs font-semibold opacity-70">
                #{String(item.dexNumber).padStart(4, "0")}
            </span>

            {/* Give it a sprite */}
            <PokemonSprite src={item.imageUrl} alt={item.name} />

            {/* Give it a name */}
            <span className="text-sm font-medium capitalize">{item.name}</span>

            {/* Show types */}
            {item.types.length > 0 && (
                <div className="flex flex-wrap items-center justify-center gap-1.5">
                    {item.types.map((typeName) => <TypeBadge key={typeName} typeName={typeName} />)}
                </div>
            )}
    </button>);
}

// Renders a single generation heading and its responsive Pokédex card grid.
function GenerationGrid({
    section,
    className,
    onSelect,
}: {
    section: GenerationSection;
    className: string;
    onSelect: (item: PokemonItem) => void;
})
{
    return (
        <section>
            <div className="mb-2 flex items-baseline justify-between gap-2 px-2">
                <div className="flex items-baseline gap-2">
                    <h2 className="text-lg font-bold">{section.name}</h2>
                    {section.region && (
                        <span className="text-xs font-semibold capitalize opacity-60">
                            {section.region}
                        </span>
                    )}
                </div>
                <span className="text-xs opacity-60">
                    {section.items.length} Pokémon
                </span>
            </div>

            {/* This is the table that always shows in the body. */}
            <div className={`grid grid-cols-3 gap-2 md:grid-cols-6 md:gap-4 ${className}`.trim()}>
                {section.items.map((item) => (
                    <PokemonCard
                        key={item.id}
                        item={item}
                        onClick={() => onSelect(item)}
                    />
                ))}
            </div>
        </section>
    );
}


// ==============================
// Component Definition
// ==============================

// Renders Pokédex sections grouped by generation and manages the selected Pokémon popup card.
export function PokedexGrid({
    sections,
    className,
}: {
    sections: GenerationSection[];
    className: string;
})
{
    const [selected, setSelected] = useState<PokemonItem | null>(null);

    useEffect(() => {
        function syncSelectedFromUrl()
        {
            const pokemonId = new URLSearchParams(window.location.hash.slice(1)).get("pokemon");
            const match = sections
                .flatMap((section) => section.items)
                .find((item) => item.id === pokemonId);
            setSelected(match ?? null);
        }

        syncSelectedFromUrl();
        window.addEventListener("hashchange", syncSelectedFromUrl);
        return () => window.removeEventListener("hashchange", syncSelectedFromUrl);
    }, [sections]);

    function selectPokemon(pokemon: PokemonItem)
    {
        const url = new URL(window.location.href);
        url.hash = new URLSearchParams({ pokemon: pokemon.id }).toString();
        window.history.replaceState(null, "", url);
        setSelected(pokemon);
    }

    function closePokemon()
    {
        if (selected) {
            const url = new URL(window.location.href);
            if (new URLSearchParams(url.hash.slice(1)).get("pokemon") === selected.id) {
                url.hash = "";
                window.history.replaceState(null, "", url);
            }
        }
        setSelected(null);
    }

    return (
        // wrap everything in a Fragment (invisible wrapper)
        // Because we can only react one single dom element
        <>
            {sections.map((section, index) => (
                <div key={section.id}>
                    {index > 0 && (
                        <div
                            aria-hidden="true"
                            className="my-8 border-t border-neutral-200 dark:border-neutral-800"
                        />
                    )}
                    <GenerationGrid
                        section={section}
                        className={className}
                        onSelect={selectPokemon}
                    />
                </div>
            ))}

            {/* This is the detail modal that shows when we want it to. */}
            {selected && (
                <PokemonDetailModal
                    key={selected.id}
                    pokemon={selected}
                    onClose={closePokemon}
                />
            )}
        </>
    );
}
