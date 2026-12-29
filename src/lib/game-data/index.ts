import formatsJson from "../../data/formats.json" with { type: "json" };
import pokemonJson from "../../data/pokemon.json" with { type: "json" };
import type { Format, Move, Pokemon, PokemonData } from "./types.ts";

export type { Format, Move, Pokemon } from "./types.ts";

// These ids are what the database stores as formatId, speciesId and move ids.
// Postgres can't check them, so look them up here before saving.
const data = pokemonJson as unknown as PokemonData;

export const formats: Format[] = formatsJson;

const formatsById = new Map(formats.map((f) => [f.id, f]));
const pokemonById = new Map(data.pokemon.map((p) => [p.id, p]));
const pokemonByName = new Map(data.pokemon.map((p) => [p.name.toLowerCase(), p]));
const movesById = new Map(data.moves.map((m) => [m.id, m]));

export const getFormat = (id: string): Format | undefined => formatsById.get(id);
export const getPokemon = (id: string): Pokemon | undefined => pokemonById.get(id);
/** Names are unique, and each form has its own, such as "Swampert (Shadow)". */
export const getPokemonByName = (name: string): Pokemon | undefined =>
  pokemonByName.get(name.trim().toLowerCase());
export const getMove = (id: string): Move | undefined => movesById.get(id);

export function isLegal(pokemon: Pokemon, format: Format): boolean {
  if (pokemon.mega && !format.allowMega) return false;
  if (format.banned?.includes(pokemon.id)) return false;
  return !format.allowed || format.allowed.includes(pokemon.id);
}

/** The Pokémon a player can choose from when building a team for a format. */
export function legalPokemon(format: Format): Pokemon[] {
  return data.pokemon.filter((pokemon) => isLegal(pokemon, format));
}
