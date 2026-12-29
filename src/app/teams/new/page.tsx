import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { auth } from "@/auth";
import { TeamForm } from "../team-form";

export const metadata: Metadata = { title: "New team | Scrims GO" };

export default function NewTeamPage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-6 py-12">
      <h1 className="text-2xl font-semibold">New team</h1>
      <Suspense>
        <NewTeam />
      </Suspense>
    </main>
  );
}

async function NewTeam() {
  await connection(); // Same reason as in UserMenu (site-header.tsx).
  const session = await auth();
  return session ? <TeamForm /> : <p>Sign in to register your teams.</p>;
}
