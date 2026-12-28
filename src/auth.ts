import NextAuth, { type DefaultSession } from "next-auth";
import Discord from "next-auth/providers/discord";
import { prisma } from "@/lib/prisma";

declare module "next-auth" {
  interface Session {
    /** `id` is Player.id. The name and image come from Discord. */
    user: { id: string } & DefaultSession["user"];
  }
}

// Reads AUTH_SECRET, AUTH_DISCORD_ID and AUTH_DISCORD_SECRET from the environment.
//
// The session lives in an encrypted cookie, so there is no sessions table.
// `auth()` returns it on the server, like Auth::user() in Laravel, or null.
export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Discord({
      // Discord names itself in the callback (`iss`), and Auth.js rejects the
      // sign-in unless it knows which name to expect.
      issuer: "https://discord.com",
      // By default this also asks for the player's email, which we don't use.
      authorization: { params: { scope: "identify" } },
    }),
  ],
  callbacks: {
    // Decides what goes in the cookie. `account` is only present right after
    // signing in, so the database isn't touched on every request.
    async jwt({ token, account }) {
      if (account) {
        const discordId = account.providerAccountId;
        const player = await prisma.player.upsert({
          where: { discordId },
          create: { discordId },
          // Not a no-op: with an empty update, Prisma searches and then inserts, so two
          // first sign-ins at once would make one fail.
          update: { discordId },
          select: { id: true },
        });
        token.sub = player.id;
      }
      return token;
    },
    // Decides what `auth()` returns, from what is in the cookie.
    session({ session, token }) {
      session.user.id = token.sub!;
      return session;
    },
  },
});
