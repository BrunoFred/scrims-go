import { TEAM_SIZE, validateTeam } from "./game-data/team.ts";

/** Reads and checks the team form. Empty `problems` means it can be saved. */
export function parseTeam(formData: FormData) {
  const field = (name: string) => String(formData.get(name) ?? "").trim();

  const values = {
    name: field("name"),
    formatId: field("formatId"),
    pokemon: Array.from({ length: TEAM_SIZE }, (_, i) => i + 1).map((slot) => ({
      slot,
      speciesId: field(`speciesId-${slot}`),
      cp: Number(field(`cp-${slot}`)),
      fastMoveId: field(`fastMoveId-${slot}`),
      chargedMove1Id: field(`chargedMove1Id-${slot}`),
      chargedMove2Id: field(`chargedMove2Id-${slot}`) || null,
      isBestBuddy: formData.has(`isBestBuddy-${slot}`), // Browsers only send ticked checkboxes.
    })),
  };

  const problems = validateTeam(values.formatId, values.pokemon);
  // \p{C} is invisible characters, as in parseProfile.
  if (!/^\P{C}{1,30}$/u.test(values.name)) {
    problems.unshift({ message: "Give the team a name of 1 to 30 visible characters" });
  }
  return { values, problems };
}
