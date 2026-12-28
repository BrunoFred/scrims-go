import assert from "node:assert/strict";
import { test } from "node:test";
import { formatFriendCode, getCountries, parseProfile } from "./profile.ts";

function parse(trainerName: string, friendCode: string, timeZone = "UTC", country = "BR") {
  const formData = new FormData();
  formData.set("trainerName", trainerName);
  formData.set("friendCode", friendCode);
  formData.set("timeZone", timeZone);
  formData.set("country", country);
  return parseProfile(formData);
}

test("parseProfile stores the friend code as digits, however it was typed", () => {
  for (const typed of ["1234 5678 9012", "1234-5678-9012", " 123456789012 "]) {
    assert.deepEqual(parse(" Ash123 ", typed), {
      values: { trainerName: "Ash123", friendCode: "123456789012", timeZone: "UTC", country: "BR" },
      errors: {},
    });
  }
  assert.equal(formatFriendCode("123456789012"), "1234 5678 9012");
});

test("parseProfile rejects bad names and friend codes", () => {
  for (const name of ["", "As", "a".repeat(16), "Ash Ketchum", "\u200b\u200b\u200b", "Ash\0"]) {
    assert.ok(parse(name, "123456789012").errors.trainerName, name);
  }
  for (const code of ["", "12345678901", "1234567890123", "12345678901a"]) {
    assert.ok(parse("Ash123", code).errors.friendCode, code);
  }
  assert.ok(parseProfile(new FormData()).errors.trainerName);
});

test("parseProfile accepts only real time zones and countries", () => {
  const place = (timeZone: string, country: string) =>
    parse("Ash123", "123456789012", timeZone, country);

  assert.deepEqual(place("America/Sao_Paulo", "BR").errors, {});
  // Two names for the same zone are saved as one.
  assert.equal(
    place("Asia/Kolkata", "IN").values.timeZone,
    place("Asia/Calcutta", "IN").values.timeZone,
  );
  for (const timeZone of ["", "Mars/Olympus", "+03:00"]) {
    assert.ok(place(timeZone, "BR").errors.timeZone, timeZone);
  }
  for (const country of ["", "br", "XX"]) {
    assert.ok(place("UTC", country).errors.country, country);
  }
});

test("every country has a name", () => {
  for (const { code, name } of getCountries()) assert.notEqual(name, code);
});
