// Rebuilds src/data/pokemon.json from PvPoke's game data (MIT license, see
// src/data/PVPOKE_LICENSE). Run it when the game changes: `npm run data:refresh`.
import { readFile, writeFile } from "node:fs/promises";
import type { Move, Pokemon, PokemonData } from "../src/lib/game-data/types.ts";

const SOURCE_URL =
  "https://raw.githubusercontent.com/pvpoke/pvpoke/master/src/data/gamemaster.json";
const OUTPUT = new URL("../src/data/pokemon.json", import.meta.url);

// Only the parts of PvPoke's file that we read.
type SourcePokemon = {
  speciesId: string;
  speciesName: string;
  dex: number;
  types: string[];
  baseStats: { atk: number; def: number; hp: number };
  fastMoves: string[];
  chargedMoves: string[];
  eliteMoves?: string[];
  legacyMoves?: string[];
  tags?: string[];
  released: boolean;
};

type SourceMove = {
  moveId: string;
  name: string;
  type: string;
  power: number;
  energy: number;
  energyGain: number;
  turns: number;
  buffs?: [number, number];
  buffsSelf?: [number, number];
  buffsOpponent?: [number, number];
  buffTarget?: "self" | "opponent" | "both";
  buffApplyChance?: string;
};

type Source = {
  timestamp: string;
  pokemon: SourcePokemon[];
  moves: SourceMove[];
};

function toPokemon(source: SourcePokemon): Pokemon {
  const tags = source.tags ?? [];
  const isShadow = tags.includes("shadow");
  const chargedMoves = [...source.chargedMoves];

  // PvPoke leaves these two out of every move list. Shadow Pokémon know
  // Frustration, and purifying one replaces it with Return. A few shadows are
  // also tagged "shadoweligible", so check for shadows first.
  if (isShadow) chargedMoves.push("FRUSTRATION");
  else if (tags.includes("shadoweligible")) chargedMoves.push("RETURN");

  return {
    id: source.speciesId,
    name: source.speciesName,
    dex: source.dex,
    types: source.types.filter((type) => type !== "none"),
    baseStats: source.baseStats,
    fastMoves: source.fastMoves,
    chargedMoves: [...new Set(chargedMoves)].sort(),
    ...(source.eliteMoves && { eliteMoves: source.eliteMoves }),
    ...(source.legacyMoves && { legacyMoves: source.legacyMoves }),
    ...(isShadow && { shadow: true }),
    ...(tags.includes("mega") && { mega: true }),
  };
}

function toMove(source: SourceMove, kind: Move["kind"]): Move {
  const { buffs, buffTarget } = source;
  const self = source.buffsSelf ?? (buffTarget === "self" ? buffs : undefined);
  const opponent =
    source.buffsOpponent ?? (buffTarget === "opponent" ? buffs : undefined);

  return {
    id: source.moveId,
    name: source.name,
    kind,
    type: source.type,
    power: source.power,
    energy: kind === "fast" ? source.energyGain : -source.energy,
    turns: source.turns,
    ...(buffs && {
      buffs: {
        chance: Number(source.buffApplyChance),
        ...(self && { self }),
        ...(opponent && { opponent }),
      },
    }),
  };
}

function build(source: Source): PokemonData {
  // "released" also drops forms that only exist during a battle, and
  // "duplicate" drops PvPoke's second copy of a Pokémon with another moveset.
  const pokemon = source.pokemon
    .filter((p) => p.released && !p.tags?.includes("duplicate"))
    .map(toPokemon);

  const fastIds = new Set(pokemon.flatMap((p) => p.fastMoves));
  const chargedIds = new Set(pokemon.flatMap((p) => p.chargedMoves));
  const moves = source.moves
    .filter((m) => fastIds.has(m.moveId) || chargedIds.has(m.moveId))
    .map((m) => toMove(m, fastIds.has(m.moveId) ? "fast" : "charged"));

  const known = new Set(moves.map((m) => m.id));
  const missing = [...fastIds, ...chargedIds].filter((id) => !known.has(id));
  if (missing.length > 0) {
    throw new Error(`Moves without details: ${missing.join(", ")}`);
  }
  if (pokemon.length === 0) throw new Error("The source has no Pokémon");

  return { sourceUpdatedAt: source.timestamp, pokemon, moves };
}

// One entry per line keeps the file small and its git diffs readable.
function serialize(data: PokemonData) {
  const lines = (items: unknown[]) =>
    items.map((item) => `    ${JSON.stringify(item)}`).join(",\n");
  return `{
  "sourceUpdatedAt": ${JSON.stringify(data.sourceUpdatedAt)},
  "pokemon": [
${lines(data.pokemon)}
  ],
  "moves": [
${lines(data.moves)}
  ]
}
`;
}

async function readPrevious(): Promise<PokemonData | null> {
  try {
    return JSON.parse(await readFile(OUTPUT, "utf8"));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}

const response = await fetch(SOURCE_URL);
if (!response.ok) throw new Error(`PvPoke answered ${response.status}`);
const data = build((await response.json()) as Source);
const previous = await readPrevious();
await writeFile(OUTPUT, serialize(data));
console.log(
  `Saved ${data.pokemon.length} Pokémon and ${data.moves.length} moves (PvPoke data from ${data.sourceUpdatedAt}).`,
);

// Saved teams and matches store these ids, so one that disappears needs a look.
for (const key of ["pokemon", "moves"] as const) {
  const current = new Set(data[key].map((item) => item.id));
  const removed = (previous?.[key] ?? [])
    .map((item) => item.id)
    .filter((id) => !current.has(id));
  if (removed.length > 0) {
    console.warn(`Removed ${key} ids, saved teams may use them: ${removed.join(", ")}`);
  }
}
