import {
  Briefcase,
  ChevronRight,
  LogOut,
  Medal,
  RefreshCw,
  Settings2,
  Shield,
  UserRound,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '@/auth/AuthProvider';
import { EmptyState, ErrorState } from '@/components/shared/DataState';
import { BadgesDialog } from '@/components/settings/BadgesDialog';
import { GroupDialog } from '@/components/settings/GroupDialog';
import { ManagementSheet } from '@/components/settings/ManagementSheet';
import { PlayersDialog } from '@/components/settings/PlayersDialog';
import { ProfileDialog } from '@/components/settings/ProfileDialog';
import { TeamsDialog } from '@/components/settings/TeamsDialog';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useAction } from '@/hooks/use-action';
import { useAsyncData } from '@/hooks/use-async-data';
import { getActiveGroup } from '@/lib/api';
import { cn } from '@/lib/utils';

type SettingsId = 'profile' | 'teams' | 'badges' | 'players' | 'management' | 'group' | 'logout';

type SettingsItem = {
  id: SettingsId;
  title: string;
  description: string;
  icon: LucideIcon;
  tone: string;
  adminOnly?: boolean;
};

const ITEMS: SettingsItem[] = [
  {
    id: 'profile',
    title: 'Meu Perfil',
    description: 'Foto, nome, apelido e posição',
    icon: UserRound,
    tone: 'bg-tint-sky/10 text-tint-sky',
  },
  {
    id: 'teams',
    title: 'Times',
    description: 'Nomes, cores e escudos 100% customizados',
    icon: Shield,
    tone: 'bg-success/10 text-success',
    adminOnly: true,
  },
  {
    id: 'badges',
    title: 'Badges',
    description: 'Ative, edite níveis e reordene conquistas',
    icon: Medal,
    tone: 'bg-tint-violet/10 text-tint-violet',
    adminOnly: true,
  },
  {
    id: 'players',
    title: 'Jogadores',
    description: 'Convites, tipo, posição e permissões',
    icon: Users,
    tone: 'bg-tint-sky/10 text-tint-sky',
    adminOnly: true,
  },
  {
    id: 'management',
    title: 'Gestão',
    description: 'Organização, competição e financeiro',
    icon: Briefcase,
    tone: 'bg-tint-violet/10 text-tint-violet',
    adminOnly: true,
  },
  {
    id: 'group',
    title: 'Trocar Grupo',
    description: 'Alterne o grupo ativo do aplicativo',
    icon: RefreshCw,
    tone: 'bg-tint-orange/10 text-tint-orange',
  },
  {
    id: 'logout',
    title: 'Sair',
    description: 'Encerrar sua sessão no aplicativo',
    icon: LogOut,
    tone: 'bg-destructive/10 text-destructive',
  },
];

export function ConfiguracoesPage() {
  const [openDialog, setOpenDialog] = useState<SettingsId | null>(null);
  const { player: authPlayer, meLoading, meError, signOut } = useAuth();
  const { run } = useAction();
  const group = useAsyncData(() => getActiveGroup(), []);

  const isAdmin = authPlayer?.role === 'ADMIN';
  const items = ITEMS.filter((item) => !item.adminOnly || isAdmin);
  const loading = (group.loading && !group.data) || (meLoading && !authPlayer);
  const loadError = group.error ?? meError;
  const hasGroup = Boolean(group.data);

  function handleItemClick(id: SettingsId) {
    if (id === 'logout') {
      void run(() => signOut(), { errorMessage: 'Não foi possível sair' });
      return;
    }
    setOpenDialog(id);
  }

  function closeDialog() {
    setOpenDialog(null);
  }

  function retryAll() {
    group.reload();
  }

  return (
    <>
      <h1 className="sr-only">Configurações</h1>
      {loading ? (
        <Card className="divide-y divide-border/70 overflow-hidden">
          {Array.from({ length: ITEMS.length }).map((_, index) => (
            <div key={index} className="flex items-center gap-3 px-4 py-3.5">
              <Skeleton className="size-10 rounded-xl" />
              <div className="flex-1 space-y-1.5">
                <Skeleton className="h-3.5 w-32" />
                <Skeleton className="h-3 w-48" />
              </div>
            </div>
          ))}
        </Card>
      ) : null}

      {!loading && loadError ? <ErrorState message={loadError} onRetry={retryAll} /> : null}

      {!loading && !loadError && !hasGroup ? (
        <EmptyState
          title="Nenhum grupo ativo"
          description="Ative um grupo para acessar as configurações."
          icon={Settings2}
        />
      ) : null}

      {!loading && !loadError && hasGroup ? (
        <Card className="divide-y divide-border/70 overflow-hidden">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleItemClick(item.id)}
              className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-accent/40"
            >
              <span
                className={cn(
                  'flex size-10 shrink-0 items-center justify-center rounded-xl border border-transparent',
                  item.tone,
                )}
              >
                <item.icon className="size-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">{item.title}</span>
                <span className="block truncate text-xs text-muted-foreground">{item.description}</span>
              </span>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
            </button>
          ))}
        </Card>
      ) : null}

      <ProfileDialog
        open={openDialog === 'profile'}
        onOpenChange={(open) => !open && closeDialog()}
        player={authPlayer}
        loading={meLoading && !authPlayer}
      />
      <TeamsDialog
        open={openDialog === 'teams'}
        onOpenChange={(open) => !open && closeDialog()}
        group={group.data}
        loading={group.loading}
      />
      <BadgesDialog
        open={openDialog === 'badges'}
        onOpenChange={(open) => !open && closeDialog()}
        groupId={group.data?.id ?? ''}
        adminId={isAdmin ? (authPlayer?.id ?? null) : null}
      />
      <PlayersDialog open={openDialog === 'players'} onOpenChange={(open) => !open && closeDialog()} />
      <ManagementSheet open={openDialog === 'management'} onOpenChange={(open) => !open && closeDialog()} />
      <GroupDialog open={openDialog === 'group'} onOpenChange={(open) => !open && closeDialog()} />
    </>
  );
}
