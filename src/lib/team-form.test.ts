import assert from "node:assert/strict";
import { test } from "node:test";
import { getPokemon } from "./game-data/index.ts";
import { parseTeam } from "./team-form.ts";

function form(changes: Record<string, string> = {}) {
  const formData = new FormData();
  const fields: Record<string, string> = { name: " Main ", formatId: "great" };
  const species = ["umbreon", "arcanine", "boltund", "dachsbun", "delcatty", "delphox"];
  species.forEach((id, i) => {
    const { fastMoves, chargedMoves } = getPokemon(id)!;
    fields[`speciesId-${i + 1}`] = id;
    fields[`cp-${i + 1}`] = "1500";
    fields[`fastMoveId-${i + 1}`] = fastMoves[0];
    fields[`chargedMove1Id-${i + 1}`] = chargedMoves[0];
    fields[`chargedMove2Id-${i + 1}`] = "";
  });
  for (const [name, value] of Object.entries({ ...fields, ...changes })) formData.set(name, value);
  return formData;
}

test("parseTeam reads a valid form", () => {
  const { values, problems } = parseTeam(form({ "isBestBuddy-1": "on" }));
  assert.deepEqual(problems, []);
  assert.equal(values.name, "Main");
  assert.equal(values.pokemon.length, 6);
  assert.equal(values.pokemon[0].isBestBuddy, true);
  assert.deepEqual(values.pokemon[1], {
    slot: 2,
    speciesId: "arcanine",
    cp: 1500,
    fastMoveId: "BITE",
    chargedMove1Id: "BULLDOZE",
    chargedMove2Id: null,
    isBestBuddy: false,
  });
});

test("parseTeam rejects bad names and incomplete forms", () => {
  for (const name of ["", "  ", "a".repeat(31), "\u200b", "Main\0"]) {
    assert.equal(parseTeam(form({ name })).problems.length, 1, JSON.stringify(name));
  }
  assert.equal(parseTeam(form({ "cp-3": "" })).problems[0].slot, 3);
  assert.equal(parseTeam(form({ "speciesId-6": "" })).problems[0].slot, 6);
  assert.ok(parseTeam(new FormData()).problems.length > 0);
});
