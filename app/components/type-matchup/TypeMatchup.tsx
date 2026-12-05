// Server Component wrapper and Suspense skeleton for the Type Matchup calculator.


// ==============================
// Imports
// ==============================

import { TypeMatchupCalculator } from "./TypeMatchupCalculator";
import { fetchAllTypes } from "./api";


// ==============================
// Types
// ==============================

export interface TypeMatchupProps
{
    className?: string;
}


// ==============================
// Subcomponents
// ==============================

// Loading placeholder shown by Suspense while Pokémon types are fetched.
export function TypeMatchupSkeleton({ className = "" }: TypeMatchupProps)
{
    return (
        <div
            aria-busy="true"
            aria-label="Loading Type Matchup"
            className={`mx-auto flex w-full max-w-5xl animate-pulse flex-col gap-6 py-4 ${className}`.trim()}>
            <div className="h-56 rounded-2xl bg-neutral-100 dark:bg-neutral-900" />
            <div className="flex flex-col gap-3">
                {Array.from({ length: 4 }, (_, i) => (
                    <div key={i} className="h-14 rounded-xl bg-neutral-100 dark:bg-neutral-900" />
                ))}
            </div>
        </div>
    );
}


// ==============================
// Component Definition
// ==============================

// Server Component that fetches all Pokémon types and renders the interactive matchup calculator.
export async function TypeMatchup({ className = "" }: TypeMatchupProps)
{
    const { types, error } = await fetchAllTypes();

    if (error)
        return <p className="p-4 text-center text-sm text-red-600">Error: {error}</p>;

    return <TypeMatchupCalculator types={types} className={className} />;
}
