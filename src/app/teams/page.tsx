import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { auth } from "@/auth";
import { getFormat, getMove, getPokemon } from "@/lib/game-data";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Your teams | Scrims GO" };

export default function TeamsPage() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-col gap-6 px-6 py-12">
      <h1 className="text-2xl font-semibold">Your teams</h1>
      <Suspense>
        <Teams />
      </Suspense>
    </main>
  );
}

async function Teams() {
  await connection(); // Same reason as in UserMenu (site-header.tsx).
  const session = await auth();
  if (!session) return <p>Sign in to register your teams.</p>;

  const teams = await prisma.team.findMany({
    where: { playerId: session.user.id },
    include: { pokemon: { orderBy: { slot: "asc" } } },
    orderBy: { id: "desc" }, // Ids start with the creation time, so newest first.
  });
  const moveName = (id: string) => getMove(id)?.name ?? id;

  return (
    <>
      <Link
        href="/teams/new"
        className="self-start rounded-full bg-foreground px-4 py-2 font-medium text-background"
      >
        New team
      </Link>
      {teams.length === 0 && <p>You have no teams yet.</p>}
      {teams.map((team) => (
        <section
          key={team.id}
          className="flex flex-col gap-2 rounded border border-black/20 p-4 dark:border-white/25"
        >
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="min-w-0 break-words font-semibold">{team.name}</h2>
            <Link
              href={`/teams/${team.id}`}
              aria-label={`Edit ${team.name}`}
              className="underline underline-offset-4"
            >
              Edit
            </Link>
          </div>
          <p className="text-sm">{getFormat(team.formatId)?.name ?? team.formatId}</p>
          <ul className="flex flex-col gap-1 text-sm">
            {team.pokemon.map((member) => (
              <li key={member.id}>
                <strong>{getPokemon(member.speciesId)?.name ?? member.speciesId}</strong>
                {member.isBestBuddy && " (best buddy)"}, CP {member.cp}: {moveName(member.fastMoveId)}, {moveName(member.chargedMove1Id)}
                {member.chargedMove2Id && `, ${moveName(member.chargedMove2Id)}`}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
