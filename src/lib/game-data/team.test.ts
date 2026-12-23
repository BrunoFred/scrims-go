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
    ...changes,
  };
}

/** A valid team, with changes applied to the Pokémon in slot 1. */
function team(changes: Partial<TeamMember> = {}): TeamMember[] {
  return [member(1, changes), ...[2, 3, 4, 5, 6].map((slot) => member(slot))];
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
  assert.equal(messages("great", [...team(), member(7)]).length, 1);
  assert.equal(messages("great", team({ slot: 2 })).length, 1);
});

test("a snapshot is an independent copy without database ids", () => {
  const row = { id: "t1", name: "Main", formatId: "great", pokemon: team().reverse() };
  const snapshot = toTeamSnapshot(row);
  row.pokemon[5].cp = 10;
  assert.deepEqual(snapshot, { name: "Main", formatId: "great", pokemon: team() });
});
