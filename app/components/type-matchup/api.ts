// PokeAPI `/type` and `/type/{name}` (`type_retrieve`) data loader.


// ==============================
// Imports
// ==============================

import { REVALIDATE_SECONDS, TYPE_LIST_URL } from "../pokedex/api";
import type { TypeListResponse } from "../pokedex/types";
import type {
    PokemonTypeInfo,
    TypeDamageRelations,
    TypeDetailApiResponse,
    TypeMatchupLoadResult,
} from "./types";


// ==============================
// Helpers
// ==============================

// Fetches JSON from a PokeAPI endpoint with Next.js revalidation caching.
async function fetchCachedJson<T>(url: string, label: string): Promise<T>
{
    const response = await fetch(url, {
        method: "GET",
        next: { revalidate: REVALIDATE_SECONDS },
    });
    if (!response.ok)
        throw new Error(`Failed to fetch ${label} (${response.status})`);

    return (await response.json()) as T;
}

// Returns true when a type participates in standard battle damage relations.
function hasBattleDamageRelations(relations: TypeDamageRelations): boolean
{
    return (
        relations.double_damage_from.length > 0
     || relations.half_damage_from.length > 0
     || relations.no_damage_from.length > 0
     || relations.double_damage_to.length > 0
     || relations.half_damage_to.length > 0
     || relations.no_damage_to.length > 0
    );
}

// Normalizes a PokeAPI `/type/{name}` response into `PokemonTypeInfo`.
function normalizeTypeInfo(raw: TypeDetailApiResponse): PokemonTypeInfo
{
    return {
        id: raw.id,
        name: raw.name,
        damageRelations: {
            doubleDamageFrom: raw.damage_relations.double_damage_from.map((t) => t.name),
            halfDamageFrom: raw.damage_relations.half_damage_from.map((t) => t.name),
            noDamageFrom: raw.damage_relations.no_damage_from.map((t) => t.name),
            doubleDamageTo: raw.damage_relations.double_damage_to.map((t) => t.name),
            halfDamageTo: raw.damage_relations.half_damage_to.map((t) => t.name),
            noDamageTo: raw.damage_relations.no_damage_to.map((t) => t.name),
        },
    };
}


// ==============================
// Public API
// ==============================

// Fetches all standard battle Pokémon types and their `damage_relations` from PokeAPI.
export async function fetchAllTypes(): Promise<TypeMatchupLoadResult>
{
    try
    {
        const typeList = await fetchCachedJson<TypeListResponse>(TYPE_LIST_URL, "type list");
        const details = await Promise.all(
            (typeList.results ?? []).map(({ name, url }) =>
                fetchCachedJson<TypeDetailApiResponse>(url, `type ${name}`)
            )
        );

        const types = details
            .filter((entry) => entry.id < 10000 && hasBattleDamageRelations(entry.damage_relations))
            .sort((a, b) => a.name.localeCompare(b.name))
            .map(normalizeTypeInfo);

        return { types, error: null };
    }
    catch (err)
    {
        console.error(err);
        return {
            types: [],
            error: err instanceof Error ? err.message : "Failed to load Pokémon types",
        };
    }
}
