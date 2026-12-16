import { Trophy } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '@/auth/AuthProvider';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { getInitials } from '@/lib/format';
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
  const title = ROUTE_TITLES[pathname] ?? 'Ranking';
  const season = group?.seasons.find((item) => item.isActive);
  const admin = group?.players.find((player) => player.role === 'ADMIN');
  const me = authPlayer ?? admin;

  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-background/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-3xl items-center gap-3 px-4">
        <Link to="/" className="flex min-w-0 flex-1 items-center gap-3" aria-label="Ir para o ranking">
          <span
            className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-card text-[color:var(--team-primary,#fff)]"
            aria-hidden
          >
            {group?.logoUrl ? (
              <img src={group.logoUrl} alt="" className="size-full object-cover" />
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

        <Link to="/configuracoes" aria-label="Abrir configurações">
          <Avatar className="size-9 border border-border">
            {me?.avatarUrl ? <AvatarImage src={me.avatarUrl} alt="" /> : null}
            <AvatarFallback className="bg-secondary text-[11px] font-bold text-foreground">
              {getInitials(me?.name ?? 'Fut do Presida')}
            </AvatarFallback>
          </Avatar>
        </Link>
      </div>
    </header>
  );
}
