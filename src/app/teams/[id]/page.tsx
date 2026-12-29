import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { TeamForm } from "../team-form";

export const metadata: Metadata = { title: "Edit team | Scrims GO" };

export default function EditTeamPage({ params }: PageProps<"/teams/[id]">) {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-6 py-12">
      <h1 className="text-2xl font-semibold">Edit team</h1>
      <Suspense>
        <EditTeam params={params} />
      </Suspense>
    </main>
  );
}

async function EditTeam({ params }: Pick<PageProps<"/teams/[id]">, "params">) {
  await connection(); // Same reason as in UserMenu (site-header.tsx).
  const session = await auth();
  if (!session) return <p>Sign in to see your teams.</p>;

  const { id } = await params;
  // Postgres throws an error when the id isn't a UUID.
  if (!/^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(id)) notFound();

  // Teams are private, so another player's team looks the same as a missing one.
  const team = await prisma.team.findUnique({
    where: { id, playerId: session.user.id },
    include: { pokemon: true },
  });
  if (!team) notFound();

  return <TeamForm team={team} />;
}
