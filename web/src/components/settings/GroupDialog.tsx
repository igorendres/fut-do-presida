import { Check, RefreshCw, Shield } from 'lucide-react';
import { useState } from 'react';
import { EmptyState, ErrorState } from '@/components/shared/DataState';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { useAsyncData } from '@/hooks/use-async-data';
import { activateGroup, getGroups } from '@/lib/api';
import { notifyDataChanged } from '@/lib/data-events';
import { getInitials } from '@/lib/format';

type GroupDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function GroupDialog({ open, onOpenChange }: GroupDialogProps) {
  const groups = useAsyncData(() => getGroups(), [], { enabled: open });
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleActivate(id: string) {
    setPendingId(id);
    setError(null);

    try {
      await activateGroup(id);
      groups.reload();
      notifyDataChanged();
    } catch (activateError) {
      setError(activateError instanceof Error ? activateError.message : 'Não foi possível trocar o grupo');
    } finally {
      setPendingId(null);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Trocar Grupo</DialogTitle>
          <DialogDescription>O grupo ativo define temporada, jogadores e partidas exibidos no app.</DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          {groups.loading && !groups.data ? (
            <div className="space-y-2">
              {Array.from({ length: 3 }).map((_, index) => (
                <Skeleton key={index} className="h-16 w-full rounded-xl" />
              ))}
            </div>
          ) : null}

          {groups.error ? <ErrorState message={groups.error} onRetry={groups.reload} /> : null}

          {groups.data?.map((group) => (
            <div
              key={group.id}
              className="flex items-center gap-3 rounded-xl border border-border bg-secondary/30 p-3"
            >
              <Avatar className="size-10 border border-border">
                <AvatarFallback className="bg-primary/10 text-primary">
                  {getInitials(group.name)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{group.name}</p>
                <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                  {group.isActive ? 'Grupo ativo no aplicativo' : 'Disponível para ativação'}
                </p>
              </div>
              {group.isActive ? (
                <Badge variant="gold" className="gap-1">
                  <Check className="size-3" /> Ativo
                </Badge>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  className="gap-1"
                  disabled={pendingId !== null}
                  onClick={() => handleActivate(group.id)}
                >
                  <RefreshCw className="size-3" />
                  {pendingId === group.id ? 'Trocando...' : 'Ativar'}
                </Button>
              )}
            </div>
          ))}

          {groups.data?.length === 0 ? (
            <EmptyState
              title="Nenhum grupo cadastrado"
              description="Cadastre um grupo para começar a organizar a pelada."
              icon={Shield}
            />
          ) : null}

          {error ? <p className="text-xs text-destructive">{error}</p> : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
