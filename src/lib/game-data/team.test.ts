import assert from "node:assert/strict";
import { test } from "node:test";
import { formats, getMove, getPokemon, legalPokemon } from "./index.ts";
import { toTeamSnapshot, validateTeam, type TeamMember } from "./team.ts";

function member(slot: number, changes: Partial<TeamMember> = {}): TeamMember {
  return {
    slot,
    speciesId: "umbreon",
    cp: 1500,
    fastMoveId: "SNARL",
    chargedMove1Id: "FOUL_PLAY",
    chargedMove2Id: "LAST_RESORT",
    isBestBuddy: false,
    ...changes,
  };
}

/** A valid team, with changes applied to the Pokémon in slot 1. */
function team(changes: Partial<TeamMember> = {}): TeamMember[] {
  const others = ["arcanine", "boltund", "dachsbun", "delcatty", "delphox"];
  return [member(1, changes), ...others.map((id, i) => species(i + 2, id))];
}

/** A Pokémon with the first moves it can learn. */
function species(slot: number, speciesId: string): TeamMember {
  const { fastMoves, chargedMoves } = getPokemon(speciesId)!;
  return member(slot, {
    speciesId,
    fastMoveId: fastMoves[0],
    chargedMove1Id: chargedMoves[0],
    chargedMove2Id: null,
  });
}

const messages = (formatId: string, members: TeamMember[]) =>
  validateTeam(formatId, members).map((problem) => problem.message);

test("every Pokémon id in formats.json exists", () => {
  for (const format of formats) {
    for (const id of [...(format.allowed ?? []), ...(format.banned ?? [])]) {
      assert.ok(getPokemon(id), `${format.id} lists the unknown Pokémon ${id}`);
    }
  }
});

test("every move a Pokémon can learn has details of the right kind", () => {
  for (const pokemon of legalPokemon({ id: "any", name: "Any", cpLimit: null, allowMega: true })) {
    for (const id of pokemon.fastMoves) assert.equal(getMove(id)?.kind, "fast", id);
    for (const id of pokemon.chargedMoves) assert.equal(getMove(id)?.kind, "charged", id);
  }
});

test("Return and Frustration are added to the right forms", () => {
  assert.ok(getPokemon("bulbasaur")?.chargedMoves.includes("RETURN"));
  assert.ok(getPokemon("bulbasaur_shadow")?.chargedMoves.includes("FRUSTRATION"));
  // PvPoke tags this shadow form as "shadoweligible" too.
  assert.ok(!getPokemon("kadabra_shadow")?.chargedMoves.includes("RETURN"));
  assert.ok(!getPokemon("umbreon")?.chargedMoves.includes("RETURN"));
});

test("accepts a valid team, with or without a second charged move", () => {
  assert.deepEqual(messages("great", team()), []);
  assert.deepEqual(messages("paw", team({ chargedMove2Id: null })), []);
});

test("enforces the CP limit of the format", () => {
  assert.deepEqual(messages("great", team({ cp: 1501 })), [
    "CP is above the Great League limit of 1500",
  ]);
  assert.deepEqual(messages("ultra", team({ cp: 1501 })), []);
  assert.deepEqual(messages("master", team({ cp: 4000 })), []);
  assert.equal(messages("great", team({ cp: 0 })).length, 1);
  assert.equal(messages("great", team({ cp: 1499.5 })).length, 1);
  assert.equal(messages("master", team({ cp: 10000 })).length, 1);
});

test("enforces which Pokémon are legal", () => {
  const azumarill = {
    speciesId: "azumarill",
    fastMoveId: "BUBBLE",
    chargedMove1Id: "ICE_BEAM",
    chargedMove2Id: "PLAY_ROUGH",
  };
  assert.deepEqual(messages("great", team(azumarill)), []);
  assert.deepEqual(messages("paw", team(azumarill)), [
    "Azumarill is not allowed in Paw Cup",
  ]);
});

test("Megas are only legal in the Mega leagues and Paw Cup", () => {
  const mega = getPokemon("houndoom_mega")!;
  const allowing = formats.filter((format) => legalPokemon(format).includes(mega));
  assert.deepEqual(
    allowing.map((format) => format.id),
    ["mega-great", "mega-ultra", "mega-master", "paw"],
  );
});

test("rejects unknown ids, wrong moves and repeated charged moves", () => {
  assert.deepEqual(messages("nope", team()), ["Unknown format: nope"]);
  assert.deepEqual(messages("great", team({ speciesId: "missingno" })), [
    "Unknown Pokémon: missingno",
  ]);
  assert.equal(messages("great", team({ fastMoveId: "BUBBLE" })).length, 1);
  assert.equal(messages("great", team({ chargedMove1Id: "SNARL" })).length, 1);
  assert.deepEqual(messages("great", team({ chargedMove2Id: "FOUL_PLAY" })), [
    "The two charged moves must be different",
  ]);
});

test("needs six Pokémon in slots 1 to 6", () => {
  assert.equal(messages("great", team().slice(0, 5)).length, 1);
  assert.equal(messages("great", [...team(), species(7, "espeon")]).length, 1);
  assert.equal(messages("great", team({ slot: 2 })).length, 1);
});

test("rejects two of the same Pokémon, in any form", () => {
  for (const id of ["arcanine", "arcanine_shadow", "arcanine_hisuian"]) {
    const problems = validateTeam("great", team(species(1, id)));
    assert.equal(problems.length, 1, id);
    assert.equal(problems[0].slot, 2);
    assert.match(problems[0].message, /^Arcanine is repeated/);
  }
});

test("allows one Mega per team", () => {
  const oneMega = team(species(1, "houndoom_mega"));
  assert.deepEqual(messages("paw", oneMega), []);
  assert.deepEqual(validateTeam("paw", oneMega.with(1, species(2, "manectric_mega"))), [
    { slot: 2, message: "A team can only have one Mega or Primal Pokémon" },
  ]);
});

test("allows one best buddy per team", () => {
  const oneBuddy = team({ isBestBuddy: true });
  assert.deepEqual(messages("great", oneBuddy), []);
  assert.deepEqual(validateTeam("great", oneBuddy.with(3, { ...oneBuddy[3], isBestBuddy: true })), [
    { slot: 4, message: "A team can only have one best buddy" },
  ]);
});

test("a snapshot is an independent copy without database ids", () => {
  const row = { id: "t1", name: "Main", formatId: "great", pokemon: team().reverse() };
  const snapshot = toTeamSnapshot(row);
  row.pokemon[5].cp = 10;
  assert.deepEqual(snapshot, { name: "Main", formatId: "great", pokemon: team() });
});
