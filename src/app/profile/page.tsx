import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { getCountries, getTimeZones } from "@/lib/profile";
import { ProfileForm } from "./profile-form";

export const metadata: Metadata = { title: "Your profile | Scrims GO" };

export default function ProfilePage() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-col gap-6 px-6 py-12">
      <h1 className="text-2xl font-semibold">Your profile</h1>
      <Suspense>
        <Profile />
      </Suspense>
    </main>
  );
}

async function Profile() {
  await connection(); // Same reason as in UserMenu (site-header.tsx).
  const session = await auth();
  const player =
    session &&
    (await prisma.player.findUnique({
      where: { id: session.user.id },
      select: { trainerName: true, friendCode: true, timeZone: true, country: true },
    }));

  if (!player) return <p>Sign in to fill in your profile.</p>;

  return (
    <ProfileForm player={player} timeZones={getTimeZones()} countries={getCountries()} />
  );
}
