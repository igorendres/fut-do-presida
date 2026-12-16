-- Saldo de goleiro legado (tabela "STATUS DOS GOLEIROS" do app anterior).
-- B = gols sofridos com time Branco (PRIMARY), P = com time Preto (SECONDARY).
ALTER TABLE "Player" ADD COLUMN "legacyGkMatches" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Player" ADD COLUMN "legacyGkConceded" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Player" ADD COLUMN "legacyGkConcededPrimary" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Player" ADD COLUMN "legacyGkConcededSecondary" INTEGER NOT NULL DEFAULT 0;
