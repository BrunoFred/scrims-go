// Allowed values for the status columns. Postgres stores them as plain text, so
// adding a value means editing this file, with no migration. src/lib/prisma.ts
// checks them whenever the app writes or reads one of these columns.
//
// These are objects instead of TypeScript enums because Node runs our tests and
// scripts directly, and it can't run the `enum` keyword.

export const AvailabilityStatus = {
  Open: "OPEN",
  Matched: "MATCHED",
  Cancelled: "CANCELLED",
} as const;
export type AvailabilityStatus = EnumValue<typeof AvailabilityStatus>;

export const ChallengeStatus = {
  Pending: "PENDING",
  Accepted: "ACCEPTED",
  Declined: "DECLINED",
} as const;
export type ChallengeStatus = EnumValue<typeof ChallengeStatus>;

type EnumValue<T> = T[keyof T];

/** Returns the value typed as the enum, or throws, like `Status::from()` in PHP. */
export function parseEnum<T extends Record<string, string>>(
  values: T,
  value: unknown,
): EnumValue<T> {
  const match = Object.values(values).find((allowed) => allowed === value);
  if (match === undefined) {
    const allowed = Object.values(values).join(", ");
    throw new Error(`Invalid value ${JSON.stringify(value)}, expected one of: ${allowed}`);
  }
  return match as EnumValue<T>;
}

/** Checks `status` in the arguments of a Prisma write. Reads pass through. */
export function checkStatus(values: Record<string, string>, args: object) {
  const { data, create, update } = args as Record<string, unknown>;
  for (const row of [data, create, update].flat()) {
    const status = (row as { status?: unknown } | undefined)?.status;
    if (status === undefined) continue; // Not being written.
    // Prisma accepts both `status: "OPEN"` and `status: { set: "OPEN" }`.
    const isSet = typeof status === "object" && status !== null && "set" in status;
    parseEnum(values, isSet ? status.set : status);
  }
}
