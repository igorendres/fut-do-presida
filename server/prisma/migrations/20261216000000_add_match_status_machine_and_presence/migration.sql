-- Máquina de estados manual da partida (DRAFT -> OPEN -> FINISHED -> CLOSED) + presença.
ALTER TABLE "Match" ALTER COLUMN "status" SET DEFAULT 'DRAFT';

-- CreateTable
CREATE TABLE "MatchPresence" (
    "id" TEXT NOT NULL,
    "matchId" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MatchPresence_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "MatchPresence_playerId_idx" ON "MatchPresence"("playerId");

-- CreateIndex
CREATE UNIQUE INDEX "MatchPresence_matchId_playerId_key" ON "MatchPresence"("matchId", "playerId");

-- AddForeignKey
ALTER TABLE "MatchPresence" ADD CONSTRAINT "MatchPresence_matchId_fkey" FOREIGN KEY ("matchId") REFERENCES "Match"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MatchPresence" ADD CONSTRAINT "MatchPresence_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player"("id") ON DELETE CASCADE ON UPDATE CASCADE;
