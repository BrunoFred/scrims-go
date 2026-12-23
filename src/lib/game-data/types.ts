// Shapes of the files in src/data.

export type Pokemon = {
  id: string;
  name: string;
  dex: number;
  types: string[];
  baseStats: { atk: number; def: number; hp: number };
  /** Every move it can know, including the elite and legacy ones. */
  fastMoves: string[];
  chargedMoves: string[];
  /** Need an Elite TM or an event. */
  eliteMoves?: string[];
  /** PvPoke marks these as legacy moves, apart from the elite ones. */
  legacyMoves?: string[];
  shadow?: boolean;
  mega?: boolean;
};

export type Move = {
  id: string;
  name: string;
  kind: "fast" | "charged";
  type: string;
  power: number;
  /** Energy gained by a fast move, or spent (negative) by a charged move. */
  energy: number;
  turns: number;
  /** Stat stage changes as [attack, defense]. Chance goes from 0 to 1. */
  buffs?: {
    chance: number;
    self?: [number, number];
    opponent?: [number, number];
  };
};

export type PokemonData = {
  /** Timestamp of the PvPoke file this was built from. */
  sourceUpdatedAt: string;
  pokemon: Pokemon[];
  moves: Move[];
};

export type Format = {
  id: string;
  name: string;
  /** null means there is no limit. */
  cpLimit: number | null;
  /** Mega and Primal forms are rejected unless this is true. */
  allowMega?: boolean;
  /** When present, only these Pokémon ids are legal. */
  allowed?: string[];
  /** These Pokémon ids are never legal. */
  banned?: string[];
};
