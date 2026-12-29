import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { auth, signIn, signOut } from "@/auth";

export function SiteHeader() {
  return (
    <header className="flex h-16 items-center justify-between border-b border-black/10 px-6 dark:border-white/15">
      <Link href="/" className="font-semibold">
        Scrims GO
      </Link>
      {/* Reading the session needs the request, so this part streams in while
          the rest of the page is served prerendered. */}
      <Suspense>
        <UserMenu />
      </Suspense>
    </header>
  );
}

async function UserMenu() {
  // Auth.js uses random values, which Next.js rejects while prerendering, so wait
  // for a real request first.
  await connection();
  const session = await auth();

  if (!session) {
    return (
      <form
        action={async () => {
          "use server";
          await signIn("discord");
        }}
      >
        <button className="cursor-pointer rounded-full bg-[#5865F2] px-4 py-2 text-sm font-medium text-white hover:bg-[#4752C4]">
          Sign in with Discord
        </button>
      </form>
    );
  }

  return (
    <div className="flex items-center gap-4 text-sm">
      <Link href="/teams" className="underline-offset-4 hover:underline">
        Teams
      </Link>
      <Link href="/profile" className="underline-offset-4 hover:underline">
        {session.user.name}
      </Link>
      <form
        action={async () => {
          "use server";
          await signOut();
        }}
      >
        <button className="cursor-pointer underline-offset-4 hover:underline">Sign out</button>
      </form>
    </div>
  );
}
