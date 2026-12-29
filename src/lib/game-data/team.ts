import { getFormat, getPokemon, isLegal } from "./index.ts";

export const TEAM_SIZE = 6;
const MIN_CP = 10; // The lowest CP a Pokémon can have in the game.
const MAX_CP = 9999; // Above any real CP. The database column can't hold much larger numbers.

export type TeamMember = {
  slot: number;
  speciesId: string;
  cp: number;
  fastMoveId: string;
  chargedMove1Id: string;
  chargedMove2Id: string | null;
  isBestBuddy: boolean;
};

/** What Match.challengerTeam and Match.ownerTeam hold. */
export type TeamSnapshot = {
  name: string;
  formatId: string;
  pokemon: TeamMember[];
};

/** `slot` is missing when the problem is with the team as a whole. */
export type TeamProblem = { slot?: number; message: string };

/** Checks a team against its format. An empty list means the team is valid. */
export function validateTeam(formatId: string, team: TeamMember[]): TeamProblem[] {
  const format = getFormat(formatId);
  if (!format) return [{ message: `Unknown format: ${formatId}` }];

  const problems: TeamProblem[] = [];
  const slots = new Set(team.map((member) => member.slot));
  const hasEverySlot = Array.from({ length: TEAM_SIZE }, (_, i) => i + 1).every(
    (slot) => slots.has(slot),
  );
  if (team.length !== TEAM_SIZE || !hasEverySlot) {
    problems.push({
      message: `A team needs exactly ${TEAM_SIZE} Pokémon, in slots 1 to ${TEAM_SIZE}`,
    });
  }

  const usedDex = new Set<number>();
  let hasMega = false;
  let hasBestBuddy = false;
  for (const member of team) {
    const { slot, cp, chargedMove1Id, chargedMove2Id } = member;
    const add = (message: string) => problems.push({ slot, message });

    if (!Number.isInteger(cp) || cp < MIN_CP || cp > MAX_CP) {
      add(`CP must be a whole number from ${MIN_CP} to ${MAX_CP}`);
    } else if (format.cpLimit !== null && cp > format.cpLimit) {
      add(`CP is above the ${format.name} limit of ${format.cpLimit}`);
    }

    if (member.isBestBuddy && hasBestBuddy) add("A team can only have one best buddy");
    hasBestBuddy ||= member.isBestBuddy;

    const pokemon = getPokemon(member.speciesId);
    if (!pokemon) {
      add(`Unknown Pokémon: ${member.speciesId}`);
      continue;
    }
    if (!isLegal(pokemon, format)) {
      add(`${pokemon.name} is not allowed in ${format.name}`);
    }
    // Every form of a Pokémon has the same Pokédex number.
    if (usedDex.has(pokemon.dex)) {
      add(`${pokemon.name} is repeated. Forms of the same Pokémon, such as Shadow, count as one`);
    }
    usedDex.add(pokemon.dex);
    if (pokemon.mega && hasMega) add("A team can only have one Mega or Primal Pokémon");
    hasMega ||= pokemon.mega === true;
    if (!pokemon.fastMoves.includes(member.fastMoveId)) {
      add(`${pokemon.name} can't use the fast move ${member.fastMoveId}`);
    }
    for (const moveId of [chargedMove1Id, chargedMove2Id]) {
      if (moveId !== null && !pokemon.chargedMoves.includes(moveId)) {
        add(`${pokemon.name} can't use the charged move ${moveId}`);
      }
    }
    if (chargedMove1Id === chargedMove2Id) {
      add("The two charged moves must be different");
    }
  }

  return problems;
}

/** Copies a team, so that a match keeps it as it was when it was made. */
export function toTeamSnapshot(team: TeamSnapshot): TeamSnapshot {
  // Picks each field, because rows from the database carry ids as well.
  return {
    name: team.name,
    formatId: team.formatId,
    pokemon: team.pokemon
      .map((member) => ({
        slot: member.slot,
        speciesId: member.speciesId,
        cp: member.cp,
        fastMoveId: member.fastMoveId,
        chargedMove1Id: member.chargedMove1Id,
        chargedMove2Id: member.chargedMove2Id,
        isBestBuddy: member.isBestBuddy,
      }))
      .sort((a, b) => a.slot - b.slot),
  };
}
