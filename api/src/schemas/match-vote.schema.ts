import { z } from 'zod';
import { idSchema, statSchema } from './common.js';

const votePlayerEntrySchema = z.object({
  playerId: idSchema,
  goals: statSchema,
  assists: statSchema,
});

export const submitVoteSchema = z
  .object({
    voterPlayerId: idSchema,
    mvpTargetId: idSchema.nullish(),
    antiMvpTargetId: idSchema.nullish(),
    players: z.array(votePlayerEntrySchema).optional(),
  })
  .superRefine((vote, ctx) => {
    if (vote.mvpTargetId && vote.mvpTargetId === vote.antiMvpTargetId) {
      ctx.addIssue({
        code: 'custom',
        message: 'MVP e Anti-MVP não podem ser o mesmo jogador',
        path: ['antiMvpTargetId'],
      });
    }

    if (vote.mvpTargetId === vote.voterPlayerId) {
      ctx.addIssue({ code: 'custom', message: 'Jogador não pode votar em si mesmo', path: ['mvpTargetId'] });
    }

    if (vote.antiMvpTargetId === vote.voterPlayerId) {
      ctx.addIssue({
        code: 'custom',
        message: 'Jogador não pode votar em si mesmo',
        path: ['antiMvpTargetId'],
      });
    }
  });

export type SubmitVoteInput = z.infer<typeof submitVoteSchema>;
