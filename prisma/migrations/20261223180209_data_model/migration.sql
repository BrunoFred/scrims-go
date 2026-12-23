-- CreateEnum
CREATE TYPE "AvailabilityStatus" AS ENUM ('OPEN', 'MATCHED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "ChallengeStatus" AS ENUM ('PENDING', 'ACCEPTED', 'DECLINED');

-- CreateTable
CREATE TABLE "Player" (
    "id" UUID NOT NULL,
    "discordId" TEXT NOT NULL,
    "trainerName" TEXT,
    "friendCode" TEXT,
    "isAdmin" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "Player_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Team" (
    "id" UUID NOT NULL,
    "playerId" UUID NOT NULL,
    "formatId" TEXT NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "Team_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TeamPokemon" (
    "id" UUID NOT NULL,
    "teamId" UUID NOT NULL,
    "slot" INTEGER NOT NULL,
    "speciesId" TEXT NOT NULL,
    "cp" INTEGER NOT NULL,
    "fastMoveId" TEXT NOT NULL,
    "chargedMove1Id" TEXT NOT NULL,
    "chargedMove2Id" TEXT,

    CONSTRAINT "TeamPokemon_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Availability" (
    "id" UUID NOT NULL,
    "playerId" UUID NOT NULL,
    "startsAt" TIMESTAMPTZ(3) NOT NULL,
    "endsAt" TIMESTAMPTZ(3) NOT NULL,
    "status" "AvailabilityStatus" NOT NULL DEFAULT 'OPEN',

    CONSTRAINT "Availability_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AvailabilityFormat" (
    "availabilityId" UUID NOT NULL,
    "formatId" TEXT NOT NULL,

    CONSTRAINT "AvailabilityFormat_pkey" PRIMARY KEY ("availabilityId","formatId")
);

-- CreateTable
CREATE TABLE "Challenge" (
    "id" UUID NOT NULL,
    "availabilityId" UUID NOT NULL,
    "challengerId" UUID NOT NULL,
    "teamId" UUID,
    "formatId" TEXT NOT NULL,
    "startsAt" TIMESTAMPTZ(3) NOT NULL,
    "status" "ChallengeStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Challenge_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Match" (
    "id" UUID NOT NULL,
    "challengeId" UUID NOT NULL,
    "challengerTeam" JSONB NOT NULL,
    "ownerTeam" JSONB NOT NULL,
    "friendRequestSenderId" UUID NOT NULL,
    "battleInviteSenderId" UUID NOT NULL,
    "bestOf" INTEGER NOT NULL DEFAULT 3,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Match_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Player_discordId_key" ON "Player"("discordId");

-- CreateIndex
CREATE INDEX "Team_playerId_idx" ON "Team"("playerId");

-- CreateIndex
CREATE UNIQUE INDEX "TeamPokemon_teamId_slot_key" ON "TeamPokemon"("teamId", "slot");

-- CreateIndex
CREATE INDEX "Availability_playerId_idx" ON "Availability"("playerId");

-- CreateIndex
CREATE INDEX "Availability_status_endsAt_idx" ON "Availability"("status", "endsAt");

-- CreateIndex
CREATE INDEX "Challenge_availabilityId_idx" ON "Challenge"("availabilityId");

-- CreateIndex
CREATE INDEX "Challenge_challengerId_idx" ON "Challenge"("challengerId");

-- CreateIndex
CREATE INDEX "Challenge_teamId_idx" ON "Challenge"("teamId");

-- CreateIndex
CREATE UNIQUE INDEX "Match_challengeId_key" ON "Match"("challengeId");

-- CreateIndex
CREATE INDEX "Match_friendRequestSenderId_idx" ON "Match"("friendRequestSenderId");

-- CreateIndex
CREATE INDEX "Match_battleInviteSenderId_idx" ON "Match"("battleInviteSenderId");

-- AddForeignKey
ALTER TABLE "Team" ADD CONSTRAINT "Team_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeamPokemon" ADD CONSTRAINT "TeamPokemon_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Team"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Availability" ADD CONSTRAINT "Availability_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AvailabilityFormat" ADD CONSTRAINT "AvailabilityFormat_availabilityId_fkey" FOREIGN KEY ("availabilityId") REFERENCES "Availability"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Challenge" ADD CONSTRAINT "Challenge_availabilityId_fkey" FOREIGN KEY ("availabilityId") REFERENCES "Availability"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Challenge" ADD CONSTRAINT "Challenge_challengerId_fkey" FOREIGN KEY ("challengerId") REFERENCES "Player"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Challenge" ADD CONSTRAINT "Challenge_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Team"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Match" ADD CONSTRAINT "Match_challengeId_fkey" FOREIGN KEY ("challengeId") REFERENCES "Challenge"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Match" ADD CONSTRAINT "Match_friendRequestSenderId_fkey" FOREIGN KEY ("friendRequestSenderId") REFERENCES "Player"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Match" ADD CONSTRAINT "Match_battleInviteSenderId_fkey" FOREIGN KEY ("battleInviteSenderId") REFERENCES "Player"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Prisma can't express CHECK constraints in the schema, so these are written by hand.
ALTER TABLE "TeamPokemon" ADD CONSTRAINT "TeamPokemon_slot_check" CHECK ("slot" BETWEEN 1 AND 6);
ALTER TABLE "Availability" ADD CONSTRAINT "Availability_window_check" CHECK ("endsAt" > "startsAt");
