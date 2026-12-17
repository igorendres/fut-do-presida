-- Regra: só jogador CONFIRMADO pode ser escalado. Limpa escalação órfã (sem presença)
-- em partidas ainda em DRAFT/OPEN (jogadas ficam intactas).
DELETE FROM "MatchPlayer" mp
USING "Match" m
WHERE mp."matchId" = m.id
  AND m.status IN ('DRAFT', 'OPEN')
  AND NOT EXISTS (
    SELECT 1 FROM "MatchPresence" p
    WHERE p."matchId" = mp."matchId"
      AND p."playerId" = mp."playerId"
  );
