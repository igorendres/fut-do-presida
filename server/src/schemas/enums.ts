import { z } from 'zod';

export const PLAYER_POSITIONS = ['GOL', 'ZAG', 'LAT', 'VOL', 'MEI', 'ATA'] as const;
export const PLAYER_TYPES = ['MENSALISTA', 'AVULSO'] as const;
export const PLAYER_ROLES = ['ADMIN', 'PLAYER'] as const;
export const MATCH_STATUSES = ['DRAFT', 'OPEN', 'FINISHED', 'CLOSED'] as const;
export const TEAMS = ['PRIMARY', 'SECONDARY'] as const;
export const BADGE_SCOPES = ['SEASON', 'CAREER'] as const;
export const BADGE_TIERS = ['GRAY', 'BRONZE', 'SILVER', 'GOLD', 'PLATINUM'] as const;
export const BADGE_RULE_TYPES = [
  'goals',
  'assists',
  'matches',
  'wins',
  'mvps',
  'bestGoals',
  'goalsConcededAsGk',
  'unbeatenStreak',
  'antiMvps',
  'defensiveWins',
  'cleanSheetsGk',
] as const;

export const playerPositionSchema = z.enum(PLAYER_POSITIONS);
export const playerTypeSchema = z.enum(PLAYER_TYPES);
export const playerRoleSchema = z.enum(PLAYER_ROLES);
export const matchStatusSchema = z.enum(MATCH_STATUSES);
export const teamSchema = z.enum(TEAMS);
export const badgeScopeSchema = z.enum(BADGE_SCOPES);
export const badgeTierSchema = z.enum(BADGE_TIERS);
export const badgeRuleTypeSchema = z.enum(BADGE_RULE_TYPES);

export type PlayerPosition = z.infer<typeof playerPositionSchema>;
export type PlayerType = z.infer<typeof playerTypeSchema>;
export type PlayerRole = z.infer<typeof playerRoleSchema>;
export type MatchStatus = z.infer<typeof matchStatusSchema>;
export type Team = z.infer<typeof teamSchema>;
export type BadgeScope = z.infer<typeof badgeScopeSchema>;
export type BadgeTierName = z.infer<typeof badgeTierSchema>;
export type BadgeRuleType = z.infer<typeof badgeRuleTypeSchema>;
