// Animated placeholder table shown by Suspense while the Pokédex is streaming/rendering



// ==============================
// Imports
// ==============================

import { PokedexGrid } from "./PokedexGrid";
import { IMAGE_SIZE_PX, SKELETON_ROWS, fetchPokedexByGeneration } from "./pokedexData";


// ==============================
// Types
// ==============================

// Properties for the `Pokedex` grid component
export interface PokedexProps
{
    className?: string;
}


// ==============================
// Subcomponents
// ==============================

// Renders one placeholder card for the loading skeleton.
function SkeletonCard()
{
    return (
        // Give it the pulse animation.
        <div className="flex animate-pulse flex-col items-center justify-center gap-1.5 rounded-xl bg-neutral-100 p-2 sm:p-3 dark:bg-neutral-900">
            {/* Give it a container for a pokedex number. */}
            <div className="h-3.5 w-12 rounded bg-neutral-200 dark:bg-neutral-800" />

            {/* Give it a container for an image. */}
            <div
                style={{ width: IMAGE_SIZE_PX, height: IMAGE_SIZE_PX }}
                className="max-w-full shrink-0 rounded-md bg-neutral-200 dark:bg-neutral-800" />

            {/* Give it a container for a name. */}
            <div className="h-4 w-20 max-w-full rounded bg-neutral-200 dark:bg-neutral-800" />

            {/* Give a container for type badges. */}
            <div className="flex gap-1.5">
                <div className="h-5 w-14 rounded-full bg-neutral-200 dark:bg-neutral-800" />
            </div>
        </div>
    );
}

// Get the whole thing
export function PokedexSkeleton({ className = "" }: PokedexProps)
{
    const cardCount = SKELETON_ROWS * 6;

    return (
        <div
            aria-busy="true"
            aria-label="Loading Pokédex"
            className={`grid grid-cols-3 gap-2 md:grid-cols-6 md:gap-4 ${className}`.trim()}>
            {Array.from({ length: cardCount }, (_, i) => (
                <SkeletonCard key={i} />
            ))}
        </div>
    );
}


// ==============================
// Component Definition
// ==============================

// Server Component that fetches the Pokédex grouped by generation and renders the interactive grid
export async function Pokedex({ className = "" }: PokedexProps)
{
    const { sections, error } = await fetchPokedexByGeneration();

    // Show error text if there was an error
    if (error)
        return <p className="p-4 text-center text-sm text-red-600">Error: {error}</p>;

    return <PokedexGrid
        sections={sections}
        className={className}/>;
}
