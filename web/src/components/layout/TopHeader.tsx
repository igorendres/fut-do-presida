import { Trophy } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '@/auth/AuthProvider';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import { useTheme } from '@/components/theme/ThemeProvider';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { getInitials } from '@/lib/format';
import { readableTeamColor } from '@/lib/team-color';
import type { Group } from '@/types/api';

const ROUTE_TITLES: Record<string, string> = {
  '/': 'Ranking',
  '/partidas': 'Partidas',
  '/estatisticas': 'Estatísticas',
  '/configuracoes': 'Configurações',
};

type TopHeaderProps = {
  group: Group | null;
};

export function TopHeader({ group }: TopHeaderProps) {
  const { pathname } = useLocation();
  const { player: authPlayer } = useAuth();
  const { theme } = useTheme();
  const title = ROUTE_TITLES[pathname] ?? 'Ranking';
  const season = group?.seasons.find((item) => item.isActive);
  const me = authPlayer;
  const primaryColor = readableTeamColor(group?.primaryTeamColor ?? '#FFFFFF', theme);

  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-background/85 pt-safe backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-3xl items-center gap-3 px-4">
        <Link to="/" className="flex min-w-0 flex-1 items-center gap-3" aria-label="Ir para o ranking">
          <span
            className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-card"
            style={{ color: primaryColor }}
            aria-hidden
          >
            {group?.logoUrl ? (
              <img src={group.logoUrl} alt="" decoding="async" className="size-full object-cover" />
            ) : (
              <Trophy className="size-5" />
            )}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-base font-black uppercase leading-tight tracking-tight">
              {title}
            </span>
            <span className="block truncate text-xs text-muted-foreground">
              {group?.name ?? 'Fut do Presida'}
              {season ? ` · ${season.year}` : ''}
            </span>
          </span>
        </Link>

        <div className="flex shrink-0 items-center gap-1">
          <ThemeToggle />
          <Link
            to="/configuracoes"
            aria-label="Abrir configurações"
            className="flex size-11 items-center justify-center rounded-full"
          >
            <Avatar className="size-10 border border-border">
              {me?.avatarUrl ? <AvatarImage src={me.avatarUrl} alt="" /> : null}
              <AvatarFallback className="bg-secondary text-[11px] font-bold text-foreground">
                {getInitials(me?.name ?? 'Fut do Presida')}
              </AvatarFallback>
            </Avatar>
          </Link>
        </div>
      </div>
    </header>
  );
}
