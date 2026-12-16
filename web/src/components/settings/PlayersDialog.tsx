import { zodResolver } from '@hookform/resolvers/zod';
import { Check, Pencil, Plus, UserRound, Users } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { EmptyState, ErrorState } from '@/components/shared/DataState';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAsyncData } from '@/hooks/use-async-data';
import { createPlayer, getPlayers, updatePlayer } from '@/lib/api';
import { notifyDataChanged } from '@/lib/data-events';
import { getInitials } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { Player, PlayerPosition, PlayerRole, PlayerType } from '@/types/api';

const POSITIONS: PlayerPosition[] = ['GOL', 'ZAG', 'LAT', 'VOL', 'MEI', 'ATA'];
const TYPES: PlayerType[] = ['MENSALISTA', 'AVULSO'];
const ROLES: PlayerRole[] = ['ADMIN', 'PLAYER'];

const playerFormSchema = z.object({
  name: z.string().trim().min(2, 'Informe o nome do jogador').max(80),
  position: z.enum(['GOL', 'ZAG', 'LAT', 'VOL', 'MEI', 'ATA']),
  type: z.enum(['MENSALISTA', 'AVULSO']),
  role: z.enum(['ADMIN', 'PLAYER']),
  level: z.number().int().min(1).max(5),
});

type PlayerFormValues = z.infer<typeof playerFormSchema>;

type PlayersDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function PlayersDialog({ open, onOpenChange }: PlayersDialogProps) {
  const players = useAsyncData(() => getPlayers(), [], { enabled: open });
  const [editingId, setEditingId] = useState<string | null>(null);
  const editedPlayer = players.data?.players.find((player) => player.id === editingId);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Jogadores</DialogTitle>
          <DialogDescription>Cadastre novos jogadores e ajuste posição, tipo e nível do elenco.</DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="create">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="create" className="gap-1.5">
              <Plus className="size-4" /> Cadastrar
            </TabsTrigger>
            <TabsTrigger value="edit" className="gap-1.5">
              <Pencil className="size-4" /> Editar
            </TabsTrigger>
          </TabsList>

          <TabsContent value="create">
            <PlayerForm key="create" onCancel={() => onOpenChange(false)} />
          </TabsContent>

          <TabsContent value="edit">
            {editingId && editedPlayer ? (
              <div className="space-y-3">
                <Button variant="ghost" size="sm" onClick={() => setEditingId(null)} className="px-2">
                  ← Voltar para a lista
                </Button>
                <PlayerForm
                  key={editedPlayer.id}
                  player={editedPlayer}
                  onSaved={() => setEditingId(null)}
                  onCancel={() => setEditingId(null)}
                />
              </div>
            ) : (
              <div className="min-h-40 max-h-[50dvh] space-y-2 overflow-y-auto pr-1">
                {players.loading && !players.data ? (
                  <div className="space-y-2">
                    {Array.from({ length: 4 }).map((_, index) => (
                      <Skeleton key={index} className="h-14 w-full rounded-xl" />
                    ))}
                  </div>
                ) : null}
                {players.error ? <ErrorState message={players.error} onRetry={players.reload} /> : null}
                {players.data?.players.length === 0 ? (
                  <EmptyState
                    title="Nenhum jogador cadastrado"
                    description="Use a aba Cadastrar para adicionar o primeiro jogador."
                    icon={Users}
                  />
                ) : null}
                {players.data?.players.map((player) => (
                  <button
                    key={player.id}
                    type="button"
                    onClick={() => setEditingId(player.id)}
                    className="flex w-full items-center gap-2 rounded-xl border border-border bg-secondary/30 p-2.5 text-left transition-colors hover:border-primary/40 hover:bg-secondary/60"
                  >
                    <Avatar className="size-9 border border-border">
                      {player.avatarUrl ? <AvatarImage src={player.avatarUrl} alt="" /> : null}
                      <AvatarFallback className="bg-secondary text-[10px] font-bold">
                        {getInitials(player.name)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{player.name}</p>
                      <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                        {player.position} · {player.type} · nível {player.level}
                      </p>
                    </div>
                    <Badge variant={player.role === 'ADMIN' ? 'gold' : 'muted'} className="text-[9px]">
                      {player.role}
                    </Badge>
                    <Pencil className="size-4 text-muted-foreground" />
                  </button>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}

function PlayerForm({
  player,
  onSaved,
  onCancel,
}: {
  player?: Player;
  onSaved?: () => void;
  onCancel: () => void;
}) {
  const [serverError, setServerError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [saved, setSaved] = useState(false);

  const form = useForm<PlayerFormValues>({
    resolver: zodResolver(playerFormSchema),
    defaultValues: {
      name: player?.name ?? '',
      position: player?.position ?? 'MEI',
      type: player?.type ?? 'MENSALISTA',
      role: player?.role ?? 'PLAYER',
      level: player?.level ?? 3,
    },
  });

  async function onSubmit(values: PlayerFormValues) {
    setPending(true);
    setServerError(null);
    setSaved(false);

    try {
      if (player) {
        await updatePlayer(player.id, values);
      } else {
        await createPlayer(values);
        form.reset();
      }
      notifyDataChanged();
      setSaved(true);
      onSaved?.();
    } catch (error) {
      setServerError(error instanceof Error ? error.message : 'Não foi possível salvar o jogador');
    } finally {
      setPending(false);
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3 pt-1">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Nome</FormLabel>
              <FormControl>
                <Input placeholder="Nome do jogador" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid grid-cols-2 gap-3">
          <FormField
            control={form.control}
            name="position"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Posição</FormLabel>
                <Select value={field.value} onValueChange={field.onChange}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {POSITIONS.map((position) => (
                      <SelectItem key={position} value={position}>
                        {position}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="level"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Nível</FormLabel>
                <Select value={String(field.value)} onValueChange={(value) => field.onChange(Number(value))}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {[1, 2, 3, 4, 5].map((level) => (
                      <SelectItem key={level} value={String(level)}>
                        {level} - {level === 1 ? 'Fraco' : level === 5 ? 'Craque' : 'Médio'}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <FormField
            control={form.control}
            name="type"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Tipo</FormLabel>
                <Select value={field.value} onValueChange={field.onChange}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {TYPES.map((type) => (
                      <SelectItem key={type} value={type}>
                        {type === 'MENSALISTA' ? 'Mensalista' : 'Avulso'}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="role"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Permissão</FormLabel>
                <Select value={field.value} onValueChange={field.onChange}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {ROLES.map((role) => (
                      <SelectItem key={role} value={role}>
                        {role === 'ADMIN' ? 'Admin' : 'Jogador'}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {serverError ? <p className="text-xs font-medium text-destructive">{serverError}</p> : null}
        {saved ? (
          <p className="flex items-center gap-1 text-xs font-medium text-emerald-400">
            <Check className="size-3.5" /> Jogador salvo.
          </p>
        ) : null}

        <div className="flex items-center justify-between gap-2 pt-1">
          <Button type="button" variant="ghost" size="sm" onClick={onCancel} className="gap-1.5">
            <UserRound className="size-4" />
            Fechar
          </Button>
          <Button type="submit" size="sm" disabled={pending} className={cn(pending && 'opacity-70')}>
            {pending ? 'Salvando...' : player ? 'Salvar jogador' : 'Cadastrar jogador'}
          </Button>
        </div>
      </form>
    </Form>
  );
}
