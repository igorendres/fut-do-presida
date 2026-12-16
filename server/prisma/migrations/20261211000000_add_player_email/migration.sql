-- Chave de vínculo do jogador: ao logar com o mesmo e-mail o usuário herda o histórico
-- sem duplicar registro. NULL permite jogadores avulsos sem e-mail (Postgres não
-- considera NULLs duplicados em índice único).
ALTER TABLE "Player" ADD COLUMN "email" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Player_groupId_email_key" ON "Player"("groupId", "email");
