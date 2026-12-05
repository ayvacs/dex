// Shared TypeScript interfaces for PokeAPI `/type/{name}` damage relations and matchup view models.


// ==============================
// PokeAPI Response Types
// ==============================

// Reference to another Pokémon type returned inside `damage_relations`.
export interface TypeRef
{
    name: string;
    url: string;
}

// Damage multiplier relations returned by PokeAPI `/type/{id or name}` (`type_retrieve`).
export interface TypeDamageRelations
{
    no_damage_to: TypeRef[];
    half_damage_to: TypeRef[];
    double_damage_to: TypeRef[];
    no_damage_from: TypeRef[];
    half_damage_from: TypeRef[];
    double_damage_from: TypeRef[];
}

// Response shape from the PokeAPI `/type/{id or name}` endpoint.
export interface TypeDetailApiResponse
{
    id: number;
    name: string;
    damage_relations: TypeDamageRelations;
    pokemon: Array<{
        slot: number;
        pokemon: {
            name: string;
            url: string;
        };
    }>;
}

// Response shape from a PokeAPI `/pokemon/{id or name}` endpoint's ability entries.
export interface PokemonAbilityApiResponse
{
    abilities: Array<{
        ability: {
            name: string;
        };
        is_hidden: boolean;
        slot: number;
    }>;
}


// ==============================
// App View Models
// ==============================

// Normalized type entry with its offensive and defensive damage relation sets.
export interface PokemonTypeInfo
{
    id: number;
    name: string;
    damageRelations: {
        doubleDamageFrom: string[];
        halfDamageFrom: string[];
        noDamageFrom: string[];
        doubleDamageTo: string[];
        halfDamageTo: string[];
        noDamageTo: string[];
    };
}

// Result wrapper returned by `fetchAllTypes` so Suspense never receives an unhandled rejection.
export interface TypeMatchupLoadResult
{
    types: PokemonTypeInfo[];
    error: string | null;
}
