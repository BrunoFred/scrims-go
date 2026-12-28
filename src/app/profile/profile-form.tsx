"use client";

import { useActionState, useSyncExternalStore } from "react";
import { formatFriendCode, type getCountries } from "@/lib/profile";
import { saveProfile } from "./actions";

const inputClass = "rounded border border-black/20 bg-background px-3 py-2 dark:border-white/25";

type Field = "trainerName" | "friendCode" | "timeZone" | "country";

type Props = {
  player: Record<Field, string | null>;
  timeZones: string[];
  countries: ReturnType<typeof getCountries>;
};

export function ProfileForm({ player, timeZones, countries }: Props) {
  const [state, formAction, pending] = useActionState(saveProfile, {});
  // React resets the inputs after each submit, so keep showing what was typed.
  const values = state.values ?? player;
  // The server can't know the browser's time zone, so it renders "" and the
  // browser fills in the real one.
  const browserTimeZone = useSyncExternalStore(
    () => () => {},
    () => Intl.DateTimeFormat().resolvedOptions().timeZone,
    () => "",
  );
  const timeZone = values.timeZone || browserTimeZone;
  const country = values.country ?? "";

  const fieldProps = (name: Field) => ({
    id: name,
    name,
    required: true,
    "aria-invalid": !!state.errors?.[name],
    "aria-describedby": `${name}-error`,
    className: inputClass,
  });
  const error = (name: Field) => (
    <p
      id={`${name}-error`}
      aria-live="polite"
      className="text-sm text-red-700 dark:text-red-400"
    >
      {state.errors?.[name]}
    </p>
  );

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <label htmlFor="trainerName">Trainer name</label>
        <input
          {...fieldProps("trainerName")}
          defaultValue={values.trainerName ?? ""}
          autoComplete="off"
        />
        {error("trainerName")}
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="friendCode">Friend code</label>
        <input
          {...fieldProps("friendCode")}
          defaultValue={formatFriendCode(values.friendCode ?? "")}
          placeholder="1234 5678 9012"
          inputMode="numeric"
          autoComplete="off"
        />
        {error("friendCode")}
      </div>
      {/* A select ignores a new defaultValue, so `key` recreates it when that changes. */}
      <div className="flex flex-col gap-1">
        <label htmlFor="country">Country</label>
        <select key={country} {...fieldProps("country")} defaultValue={country}>
          <option value="">Choose a country</option>
          {countries.map(({ code, name }) => (
            <option key={code} value={code}>
              {name}
            </option>
          ))}
        </select>
        {error("country")}
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="timeZone">Time zone</label>
        <select key={timeZone} {...fieldProps("timeZone")} defaultValue={timeZone}>
          {/* The browser may use a name that isn't in our list. Saving converts it. */}
          {!timeZones.includes(timeZone) && (
            <option value={timeZone}>{timeZone || "Choose a time zone"}</option>
          )}
          {timeZones.map((zone) => (
            <option key={zone}>{zone}</option>
          ))}
        </select>
        {error("timeZone")}
      </div>
      <button
        disabled={pending}
        className="cursor-pointer rounded-full bg-foreground px-4 py-2 font-medium text-background disabled:opacity-50"
      >
        Save
      </button>
      <p role="status">{state.message}</p>
    </form>
  );
}
