import { Shield } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Group, Team } from '@/types/api';

type TeamVisual = {
  name: string;
  color: string;
  logoUrl: string | null;
};

const FALLBACK: Record<Team, TeamVisual> = {
  PRIMARY: { name: 'Branco', color: '#FFFFFF', logoUrl: null },
  SECONDARY: { name: 'Preto', color: '#DAA520', logoUrl: null },
};

export function getTeamVisual(group: Group | null, team: Team): TeamVisual {
  if (!group) {
    return FALLBACK[team];
  }

  if (team === 'PRIMARY') {
    return {
      name: group.primaryTeamName,
      color: group.primaryTeamColor,
      logoUrl: group.primaryTeamLogoUrl,
    };
  }

  return {
    name: group.secondaryTeamName,
    color: group.secondaryTeamColor,
    logoUrl: group.secondaryTeamLogoUrl,
  };
}

type TeamCrestProps = {
  group: Group | null;
  team: Team;
  className?: string;
};

export function TeamCrest({ group, team, className }: TeamCrestProps) {
  const visual = getTeamVisual(group, team);

  return (
    <span
      className={cn(
        'flex items-center justify-center overflow-hidden rounded-full border bg-card',
        className,
      )}
      style={{ borderColor: `${visual.color}66`, backgroundColor: `${visual.color}1a` }}
    >
      {visual.logoUrl ? (
        <img
          src={visual.logoUrl}
          alt={visual.name}
          loading="lazy"
          decoding="async"
          className="size-full object-cover"
        />
      ) : (
        <Shield className="size-1/2" style={{ color: visual.color }} aria-hidden />
      )}
    </span>
  );
}

type TeamLabelProps = {
  group: Group | null;
  team: Team;
  className?: string;
};

export function TeamLabel({ group, team, className }: TeamLabelProps) {
  const visual = getTeamVisual(group, team);

  return (
    <span
      className={cn('text-[10px] font-bold uppercase tracking-wide', className)}
      style={{ color: visual.color }}
    >
      {visual.name}
    </span>
  );
}
