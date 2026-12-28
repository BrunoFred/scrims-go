// ISO 3166 country codes. JavaScript can name them, but it has no list of them.
const countryCodes = `
  AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO
  BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ
  DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP
  GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG
  KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML
  MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE
  PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL
  SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM
  US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW
`.trim().split(/\s+/);

/** Every country with its English name, in alphabetical order. */
export function getCountries() {
  const names = new Intl.DisplayNames("en", { type: "region" });
  return countryCodes
    .map((code) => ({ code, name: names.of(code)! }))
    .sort((a, b) => a.name.localeCompare(b.name, "en"));
}

export function getTimeZones() {
  return [...Intl.supportedValuesOf("timeZone"), "UTC"];
}

/** Browsers name some zones differently (Asia/Kolkata, Asia/Calcutta). Returns our name. */
function parseTimeZone(value: string) {
  try {
    const { timeZone } = new Intl.DateTimeFormat("en", { timeZone: value }).resolvedOptions();
    return getTimeZones().includes(timeZone) ? timeZone : "";
  } catch {
    return ""; // Intl throws when it doesn't know the zone.
  }
}

/** Cleans and checks the profile form. Empty `errors` means it can be saved. */
export function parseProfile(formData: FormData) {
  const trainerName = String(formData.get("trainerName") ?? "").trim();
  // The game shows friend codes as "1234 5678 9012". We store only the digits.
  const friendCode = String(formData.get("friendCode") ?? "").replace(/[\s-]/g, "");
  const timeZone = parseTimeZone(String(formData.get("timeZone") ?? ""));
  const country = String(formData.get("country") ?? "");

  const values = { trainerName, friendCode, timeZone, country };
  const errors: Partial<typeof values> = {};
  // Loose on purpose: the game's exact naming rules aren't officially documented.
  // \p{C} is invisible characters, which would let a name look blank.
  if (!/^[^\s\p{C}]{3,15}$/u.test(trainerName)) {
    errors.trainerName = "Use your in-game name: 3 to 15 characters, no spaces";
  }
  if (!/^\d{12}$/.test(friendCode)) {
    errors.friendCode = "A friend code has 12 digits";
  }
  if (!timeZone) errors.timeZone = "Choose your time zone";
  if (!countryCodes.includes(country)) errors.country = "Choose your country";
  return { values, errors };
}

/** "123456789012" becomes "1234 5678 9012", as the game shows it. */
export function formatFriendCode(friendCode: string) {
  return friendCode.replace(/^(\d{4})(\d{4})(\d{4})$/, "$1 $2 $3");
}
