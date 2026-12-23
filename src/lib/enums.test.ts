import assert from "node:assert/strict";
import { test } from "node:test";
import { AvailabilityStatus, ChallengeStatus, checkStatus, parseEnum } from "./enums.ts";

test("parseEnum accepts only the listed values", () => {
  assert.equal(parseEnum(ChallengeStatus, "PENDING"), ChallengeStatus.Pending);
  assert.throws(() => parseEnum(ChallengeStatus, "ACEPTED"), /expected one of: PENDING/);
  assert.throws(() => parseEnum(ChallengeStatus, "Pending"));
  assert.throws(() => parseEnum(ChallengeStatus, null));
});

test("checkStatus covers every way Prisma writes a row", () => {
  const check = (args: object) => () => checkStatus(AvailabilityStatus, args);

  assert.doesNotThrow(check({ data: { status: "OPEN" } }));
  assert.doesNotThrow(check({ data: { playerId: "p1" } }));
  assert.doesNotThrow(check({ where: { status: { in: ["OPEN"] } } }));

  assert.throws(check({ data: { status: "OPN" } }));
  assert.throws(check({ data: { status: { set: "OPN" } } }));
  assert.throws(check({ data: [{ status: "OPEN" }, { status: "OPN" }] }));
  assert.throws(check({ create: { status: "OPN" }, update: {} }));
  assert.throws(check({ create: {}, update: { status: "OPN" } }));
});
