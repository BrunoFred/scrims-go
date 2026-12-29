"use server";

import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { Prisma } from "@/generated/prisma/client";
import type { TeamProblem } from "@/lib/game-data/team";
import { prisma } from "@/lib/prisma";
import { parseTeam } from "@/lib/team-form";

/** Creates a team, or replaces the one with this id. Returns what needs fixing. */
export async function saveTeam(
  id: string | null,
  _previous: TeamProblem[],
  formData: FormData,
): Promise<TeamProblem[]> {
  const { values, problems } = parseTeam(formData);
  if (problems.length > 0) return problems;

  const session = await auth();
  if (!session) {
    return [{ message: "We couldn't confirm your sign-in. Try again, or sign in again." }];
  }

  const { pokemon, ...team } = values;
  const playerId = session.user.id;
  if (id === null) {
    await prisma.team.create({ data: { ...team, playerId, pokemon: { create: pokemon } } });
  } else {
    try {
      // Prisma runs this in one transaction, so a failure keeps the old Pokémon.
      await prisma.team.update({
        where: { id, playerId },
        data: { ...team, pokemon: { deleteMany: {}, create: pokemon } },
      });
    } catch (error) {
      // P2025: no such row, because it was deleted or belongs to someone else.
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
        return [{ message: "This team no longer exists" }];
      }
      throw error;
    }
  }
  // "replace" keeps the browser's back button from reopening the sent form.
  redirect("/teams", "replace");
}

export async function deleteTeam(id: string) {
  const session = await auth();
  if (session) await prisma.team.deleteMany({ where: { id, playerId: session.user.id } });
  redirect("/teams", "replace");
}
