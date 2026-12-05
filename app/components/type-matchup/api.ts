// PokeAPI `/type` and `/type/{name}` (`type_retrieve`) data loader.


// ==============================
// Imports
// ==============================

import { REVALIDATE_SECONDS, TYPE_LIST_URL } from "../pokedex/api";
import type { TypeListResponse } from "../pokedex/types";
import type {
    PokemonAbilityApiResponse,
    PokemonTypeInfo,
    TypeDamageRelations,
    TypeDetailApiResponse,
    TypeMatchupLoadResult,
} from "./types";


// ==============================
// Helpers
// ==============================

// Fetches JSON from PokeAPI, using Next.js revalidation on the server.
async function fetchCachedJson<T>(url: string, label: string, signal?: AbortSignal): Promise<T>
{
    const response = typeof window === "undefined"
        ? await fetch(url, {
              method: "GET",
              next: { revalidate: REVALIDATE_SECONDS },
              signal,
          })
        : await fetch(url, { method: "GET", signal });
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

// Fetches abilities from Pokémon that have every selected type.
export async function fetchAbilitiesForTypes(typeNames: string[], signal?: AbortSignal): Promise<string[]>
{
    if (typeNames.length < 1 || typeNames.length > 2 || new Set(typeNames).size !== typeNames.length)
        throw new Error("Select one or two different Pokémon types");

    const typeDetails = await Promise.all(
        typeNames.map((name) =>
            fetchCachedJson<TypeDetailApiResponse>(
                `${TYPE_LIST_URL}${encodeURIComponent(name)}/`,
                `type ${name}`,
                signal
            )
        )
    );
    if (typeDetails.some((type) => type.id >= 10000 || !hasBattleDamageRelations(type.damage_relations)))
        throw new Error("One or more selected types are not supported");

    const pokemonTypes = new Map<string, { url: string; types: Set<string> }>();
    for (const type of typeDetails)
    {
        for (const entry of type.pokemon ?? [])
        {
            const current = pokemonTypes.get(entry.pokemon.name) ?? {
                url: entry.pokemon.url,
                types: new Set<string>(),
            };
            current.types.add(type.name);
            pokemonTypes.set(entry.pokemon.name, current);
        }
    }

    const matchingPokemon = [...pokemonTypes.values()]
        .filter((pokemon) => typeNames.every((name) => pokemon.types.has(name)));
    const abilities = new Set<string>();

    for (let index = 0; index < matchingPokemon.length; index += 12)
    {
        const batch = matchingPokemon.slice(index, index + 12);
        const pokemonDetails = await Promise.all(
            batch.map(({ url }) =>
                fetchCachedJson<PokemonAbilityApiResponse>(url, "Pokémon abilities", signal)
            )
        );
        for (const pokemon of pokemonDetails)
        {
            for (const entry of pokemon.abilities ?? [])
                abilities.add(entry.ability.name);
        }
    }

    return [...abilities].sort((a, b) => a.localeCompare(b));
}
