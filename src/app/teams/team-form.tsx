"use client";

import { useRouter } from "next/navigation";
import { startTransition, useActionState, useId, useState } from "react";
import { formats, getFormat, getMove, getPokemon, getPokemonByName, legalPokemon } from "@/lib/game-data";
import { TEAM_SIZE, type TeamMember, type TeamSnapshot } from "@/lib/game-data/team";
import { deleteTeam, saveTeam } from "./actions";

const inputClass =
  "w-full rounded border border-black/20 bg-background px-3 py-2 dark:border-white/25";
const errorClass = "text-sm text-red-700 dark:text-red-400";

type Props = { team?: TeamSnapshot & { id: string } };

export function TeamForm(props: Props) {
  // Next.js keeps recent pages alive when you leave them. This key makes a link
  // open a fresh form, while the back button still restores a draft.
  return <Form key={useRouter().bfcacheId} {...props} />;
}

function Form({ team }: Props) {
  const [problems, submit, pending] = useActionState(saveTeam.bind(null, team?.id ?? null), []);
  const [formatId, setFormatId] = useState(team?.formatId ?? formats[0].id);
  const [bestBuddySlot, setBestBuddySlot] = useState(
    team?.pokemon.find((member) => member.isBestBuddy)?.slot,
  );
  const format = getFormat(formatId);
  const listId = useId();
  const teamProblems = problems.filter((problem) => problem.slot === undefined);

  return (
    <>
      <form
        // With `action`, React would reset the inputs after each submit.
        onSubmit={(event) => {
          event.preventDefault();
          const formData = new FormData(event.currentTarget);
          startTransition(() => submit(formData));
        }}
        className="flex flex-col gap-5"
      >
        <label className="flex flex-col gap-1">
          Team name
          <input
            name="name"
            defaultValue={team?.name}
            required
            maxLength={30}
            autoComplete="off"
            className={inputClass}
          />
        </label>
        <label className="flex flex-col gap-1">
          Format
          <select
            name="formatId"
            value={formatId}
            onChange={(event) => setFormatId(event.target.value)}
            className={inputClass}
          >
            {formats.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>

        <datalist id={listId}>
          {format && legalPokemon(format).map(({ id, name }) => <option key={id} value={name} />)}
        </datalist>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: TEAM_SIZE }, (_, i) => i + 1).map((slot) => (
            <PokemonFields
              key={slot}
              slot={slot}
              member={team?.pokemon.find((member) => member.slot === slot)}
              listId={listId}
              maxCp={format?.cpLimit ?? undefined}
              isBestBuddy={slot === bestBuddySlot}
              onBestBuddyChange={(checked) => setBestBuddySlot(checked ? slot : undefined)}
              errors={problems.filter((p) => p.slot === slot).map((p) => p.message)}
            />
          ))}
        </div>

        <div role="alert" className={errorClass}>
          {teamProblems.map(({ message }) => (
            <p key={message}>{message}</p>
          ))}
          {problems.length > teamProblems.length && <p>Fix the Pokémon marked above</p>}
        </div>
        <button
          disabled={pending}
          className="cursor-pointer rounded-full bg-foreground px-4 py-2 font-medium text-background disabled:opacity-50"
        >
          Save
        </button>
      </form>
      {team && (
        <form
          action={deleteTeam.bind(null, team.id)}
          onSubmit={(event) => {
            if (!confirm(`Delete ${team.name}? This can't be undone.`)) event.preventDefault();
          }}
        >
          <button className="cursor-pointer text-red-700 underline underline-offset-4 dark:text-red-400">
            Delete team
          </button>
        </form>
      )}
    </>
  );
}

type PokemonFieldsProps = {
  slot: number;
  member?: TeamMember;
  listId: string;
  maxCp?: number;
  isBestBuddy: boolean;
  onBestBuddyChange: (checked: boolean) => void;
  errors: string[];
};

function PokemonFields({
  slot,
  member,
  listId,
  maxCp,
  isBestBuddy,
  onBestBuddyChange,
  errors,
}: PokemonFieldsProps) {
  const savedName = member && (getPokemon(member.speciesId)?.name ?? member.speciesId);
  const [name, setName] = useState(savedName ?? "");
  const pokemon = getPokemonByName(name);
  const errorId = useId();

  const moveSelect = (
    label: string,
    field: "fastMoveId" | "chargedMove1Id" | "chargedMove2Id",
    moves: string[],
  ) => (
    <label className="flex flex-col gap-1">
      {label}
      <select
        name={`${field}-${slot}`}
        // Keeps the saved move only while its own Pokémon is selected.
        defaultValue={(pokemon?.id === member?.speciesId && member?.[field]) || ""}
        required={field !== "chargedMove2Id"}
        className={inputClass}
      >
        <option value="">{field === "chargedMove2Id" ? "None" : "Choose a move"}</option>
        {moves.map((id) => (
          <option key={id} value={id}>
            {getMove(id)?.name ?? id}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <fieldset
      aria-describedby={errorId}
      className="flex min-w-0 flex-col gap-3 rounded border border-black/20 p-4 dark:border-white/25"
    >
      <legend className="px-1 font-medium">Pokémon {slot}</legend>
      <label className="flex flex-col gap-1">
        Pokémon
        <input
          list={listId}
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Type to search"
          required
          autoComplete="off"
          className={inputClass}
        />
      </label>
      <input type="hidden" name={`speciesId-${slot}`} value={pokemon?.id ?? name} />
      <label className="flex flex-col gap-1">
        CP
        <input
          name={`cp-${slot}`}
          type="number"
          min={10}
          max={maxCp}
          defaultValue={member?.cp}
          required
          // Hides the up and down arrows: Firefox needs the first class, other browsers the second.
          className={`${inputClass} [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none`}
        />
      </label>
      <label className="flex items-center gap-2">
        <input
          name={`isBestBuddy-${slot}`}
          type="checkbox"
          checked={isBestBuddy}
          onChange={(event) => onBestBuddyChange(event.target.checked)}
          className="size-4"
        />
        Best buddy
      </label>
      {pokemon && (
        // The key recreates the selects when the Pokémon changes.
        <div key={pokemon.id} className="flex flex-col gap-3">
          {moveSelect("Fast move", "fastMoveId", pokemon.fastMoves)}
          {moveSelect("Charged move 1", "chargedMove1Id", pokemon.chargedMoves)}
          {moveSelect("Charged move 2", "chargedMove2Id", pokemon.chargedMoves)}
        </div>
      )}
      <div id={errorId} className={errorClass}>
        {errors.map((message) => (
          <p key={message}>{message}</p>
        ))}
      </div>
    </fieldset>
  );
}
