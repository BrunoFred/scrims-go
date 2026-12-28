"use server";

import { refresh } from "next/cache";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { parseProfile } from "@/lib/profile";

export type ProfileState = Partial<ReturnType<typeof parseProfile>> & { message?: string };

export async function saveProfile(_previous: ProfileState, formData: FormData): Promise<ProfileState> {
  const profile = parseProfile(formData);

  // Anyone can call an action directly, so the page's own check isn't enough.
  const session = await auth();
  if (!session) return { ...profile, message: "We couldn't confirm your sign-in. Try again, or sign in again." };

  if (Object.keys(profile.errors).length > 0) return profile;

  await prisma.player.update({ where: { id: session.user.id }, data: profile.values });
  refresh();
  return { ...profile, message: "Profile saved" };
}
