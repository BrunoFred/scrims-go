import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { AvailabilityStatus, ChallengeStatus, checkStatus, parseEnum } from "@/lib/enums";

// Reuse one client during development. Hot reload re-imports this module,
// and without this every reload would open a new pool of connections.
const globalForPrisma = globalThis as unknown as {
  prisma?: ReturnType<typeof createClient>;
};

function createClient() {
  const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
  return new PrismaClient({ adapter }).$extends({
    // Like $casts in Eloquent: `query` checks a status before it is written, and
    // `result` types it as the enum when it is read.
    // Prisma skips `query` for nested writes, so don't set a status inside
    // another model's create or update. Write the row itself instead.
    query: {
      availability: {
        $allOperations({ args, query }) {
          checkStatus(AvailabilityStatus, args);
          return query(args);
        },
      },
      challenge: {
        $allOperations({ args, query }) {
          checkStatus(ChallengeStatus, args);
          return query(args);
        },
      },
    },
    result: {
      availability: {
        status: {
          needs: { status: true },
          compute: ({ status }) => parseEnum(AvailabilityStatus, status),
        },
      },
      challenge: {
        status: {
          needs: { status: true },
          compute: ({ status }) => parseEnum(ChallengeStatus, status),
        },
      },
    },
  });
}

export const prisma = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
