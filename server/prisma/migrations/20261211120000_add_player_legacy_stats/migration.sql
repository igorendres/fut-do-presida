-- Totais agregados importados do app anterior (J/V/E/D/G/A). O ranking/stats
-- somam esses valores com os dados derivados de MatchPlayer.
ALTER TABLE "Player" ADD COLUMN "legacyMatches" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Player" ADD COLUMN "legacyWins" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Player" ADD COLUMN "legacyDraws" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Player" ADD COLUMN "legacyLosses" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Player" ADD COLUMN "legacyGoals" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Player" ADD COLUMN "legacyAssists" INTEGER NOT NULL DEFAULT 0;
