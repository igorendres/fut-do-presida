import { Check, ChevronDown, ChevronUp, GripVertical, Loader2, Medal } from 'lucide-react';
import { useEffect, useState } from 'react';
import { EmptyState } from '@/components/shared/DataState';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { useAction } from '@/hooks/use-action';
import { useAsyncData } from '@/hooks/use-async-data';
import { getGroupBadges, updateGroupBadges } from '@/lib/api';
import { notifyDataChanged } from '@/lib/data-events';
import { cn } from '@/lib/utils';
import type { BadgeDefinition, BadgeTierName } from '@/types/api';

const TIERS: Array<{ value: BadgeTierName; label: string; className: string }> = [
  { value: 'GRAY', label: 'Cinza', className: 'border-tint-slate/40 bg-tint-slate/10 text-tint-slate' },
  { value: 'BRONZE', label: 'Bronze', className: 'border-tint-orange/40 bg-tint-orange/10 text-tint-orange' },
  { value: 'SILVER', label: 'Prata', className: 'border-tint-zinc/40 bg-tint-zinc/10 text-tint-zinc' },
  { value: 'GOLD', label: 'Ouro', className: 'border-primary/30 bg-primary/10 text-primary' },
  { value: 'PLATINUM', label: 'Platina', className: 'border-tint-cyan/40 bg-tint-cyan/10 text-tint-cyan' },
];

type TierDraft = { tier: BadgeTierName; thresholdValue: number };
type BadgeDraft = Omit<BadgeDefinition, 'tiers'> & { tiers: TierDraft[] };

type BadgesDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  groupId: string;
  adminId: string | null;
};

export function BadgesDialog({ open, onOpenChange, groupId, adminId }: BadgesDialogProps) {
  const { data, loading, error: loadError, reload } = useAsyncData(
    () => (adminId ? getGroupBadges(groupId, adminId) : Promise.resolve([])),
    [groupId, adminId],
    { enabled: open && Boolean(groupId && adminId) },
  );
  const [badges, setBadges] = useState<BadgeDraft[]>([]);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { run, pending } = useAction();

  useEffect(() => {
    if (!open || !data) {
      return;
    }

    setBadges(data.map(toDraft));
    setError(null);
  }, [open, data]);

  function updateBadge(id: string, updater: (badge: BadgeDraft) => BadgeDraft) {
    setBadges((current) => current.map((badge) => (badge.id === id ? updater(badge) : badge)));
  }

  function moveBadge(id: string, direction: -1 | 1) {
    setBadges((current) => {
      const index = current.findIndex((badge) => badge.id === id);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= current.length) {
        return current;
      }

      const next = [...current];
      const [item] = next.splice(index, 1);
      if (item) {
        next.splice(target, 0, item);
      }
      return next;
    });
  }

  function handleDrop(targetId: string) {
    if (!draggedId || draggedId === targetId) {
      setDraggedId(null);
      return;
    }

    setBadges((current) => {
      const from = current.findIndex((badge) => badge.id === draggedId);
      const to = current.findIndex((badge) => badge.id === targetId);
      if (from < 0 || to < 0) {
        return current;
      }

      const next = [...current];
      const [item] = next.splice(from, 1);
      if (item) {
        next.splice(to, 0, item);
      }
      return next;
    });
    setDraggedId(null);
  }

  async function handleSave() {
    if (!adminId) {
      return;
    }

    const validation = validateBadges(badges);
    if (validation) {
      setError(validation);
      return;
    }

    setError(null);

    const result = await run(
      () =>
        updateGroupBadges(groupId, adminId, {
          badges: badges.map((badge, index) => ({
            id: badge.id,
            isActive: badge.isActive,
            sortOrder: index,
            tiers: badge.tiers,
          })),
        }),
      { successMessage: 'Configurações de badges salvas.' },
    );

    if (result.ok) {
      notifyDataChanged();
      onOpenChange(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Medal className="size-4 text-primary" />
            Badges
          </DialogTitle>
          <DialogDescription>
            Ative, edite os 5 níveis e reordene as conquistas. Arraste pelo punho ou use as setas.
          </DialogDescription>
        </DialogHeader>

        {!adminId ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            Apenas administradores podem gerenciar badges.
          </p>
        ) : null}

        {loading && !data && adminId ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <Skeleton key={index} className="h-36 w-full rounded-xl" />
            ))}
          </div>
        ) : null}

        {loadError ? (
          <div className="space-y-2 py-4 text-center">
            <p className="text-sm text-destructive">{loadError}</p>
            <Button type="button" size="sm" variant="outline" onClick={reload}>
              Tentar de novo
            </Button>
          </div>
        ) : null}

        {adminId && badges.length > 0 ? (
          <div className="max-h-[60dvh] space-y-3 overflow-y-auto pr-1">
            {badges.map((badge, index) => (
              <BadgeEditor
                key={badge.id}
                badge={badge}
                first={index === 0}
                last={index === badges.length - 1}
                dragged={draggedId === badge.id}
                onDragStart={() => setDraggedId(badge.id)}
                onDragEnd={() => setDraggedId(null)}
                onDrop={() => handleDrop(badge.id)}
                onMove={(direction) => moveBadge(badge.id, direction)}
                onChange={(updater) => updateBadge(badge.id, updater)}
              />
            ))}
          </div>
        ) : null}

        {adminId && !loading && badges.length === 0 && !loadError ? (
          <EmptyState
            title="Nenhuma badge cadastrada"
            description="As badges de conquistas aparecerão aqui após o cadastro."
            icon={Medal}
          />
        ) : null}

        {error ? <p className="text-xs font-medium text-destructive">{error}</p> : null}

        <DialogFooter>
          <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button type="button" onClick={() => void handleSave()} disabled={pending || !adminId || badges.length === 0}>
            {pending ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
            Salvar badges
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

type BadgeEditorProps = {
  badge: BadgeDraft;
  first: boolean;
  last: boolean;
  dragged: boolean;
  onDragStart: () => void;
  onDragEnd: () => void;
  onDrop: () => void;
  onMove: (direction: -1 | 1) => void;
  onChange: (updater: (badge: BadgeDraft) => BadgeDraft) => void;
};

function BadgeEditor({
  badge,
  first,
  last,
  dragged,
  onDragStart,
  onDragEnd,
  onDrop,
  onMove,
  onChange,
}: BadgeEditorProps) {
  function handleThreshold(tier: BadgeTierName, raw: string) {
    const thresholdValue = Math.max(0, Number.parseInt(raw, 10) || 0);
    onChange((current) => ({
      ...current,
      tiers: current.tiers.map((entry) => (entry.tier === tier ? { ...entry, thresholdValue } : entry)),
    }));
  }

  return (
    <section
      onDragOver={(event) => event.preventDefault()}
      onDrop={onDrop}
      className={cn(
        'rounded-xl border border-border bg-secondary/20 p-3 transition-colors',
        dragged && 'border-primary/50 opacity-60',
      )}
    >
      <header className="flex flex-wrap items-start gap-2">
        <span
          draggable
          onDragStart={onDragStart}
          onDragEnd={onDragEnd}
          className="mt-0.5 cursor-grab text-muted-foreground active:cursor-grabbing"
          title="Arraste para reordenar"
          aria-label={`Arrastar ${badge.name}`}
        >
          <GripVertical className="size-4" />
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <p className="text-xs font-black uppercase tracking-wide">{badge.name}</p>
            <Badge variant={badge.scope === 'SEASON' ? 'gold' : 'muted'} className="px-1.5 py-0 text-[8px]">
              {badge.scope === 'SEASON' ? 'Temporada' : 'Carreira'}
            </Badge>
          </div>
          {badge.description ? (
            <p className="mt-0.5 text-[10px] text-muted-foreground">{badge.description}</p>
          ) : null}
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-x-2 gap-y-1">
          <div className="flex items-center">
            <button
              type="button"
              onClick={() => onMove(-1)}
              disabled={first}
              className="flex size-11 items-center justify-center text-muted-foreground transition-colors hover:text-foreground disabled:opacity-30"
              aria-label={`Mover ${badge.name} para cima`}
            >
              <ChevronUp className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => onMove(1)}
              disabled={last}
              className="flex size-11 items-center justify-center text-muted-foreground transition-colors hover:text-foreground disabled:opacity-30"
              aria-label={`Mover ${badge.name} para baixo`}
            >
              <ChevronDown className="size-4" />
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-[9px] font-semibold uppercase tracking-wide text-muted-foreground">Ativa</span>
            <Switch
              checked={badge.isActive}
              onCheckedChange={(isActive) => onChange((current) => ({ ...current, isActive }))}
              aria-label={`Ativar ${badge.name}`}
            />
          </div>
        </div>
      </header>

      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
        {badge.tiers.map((tier) => {
          const meta = TIERS.find((item) => item.value === tier.tier);
          return (
            <div key={tier.tier} className="space-y-1">
              <Label className="flex items-center gap-1">
                <span className={cn('rounded border px-1 py-px text-[8px] font-bold', meta?.className)}>
                  {meta?.label ?? tier.tier}
                </span>
              </Label>
              <Input
                type="number"
                min={0}
                value={tier.thresholdValue}
                onChange={(event) => handleThreshold(tier.tier, event.target.value)}
                className="text-base"
                aria-label={`${meta?.label ?? tier.tier} de ${badge.name}`}
              />
            </div>
          );
        })}
      </div>
    </section>
  );
}

function toDraft(badge: BadgeDefinition): BadgeDraft {
  return {
    ...badge,
    tiers: TIERS.map((tier) => ({
      tier: tier.value,
      thresholdValue: badge.tiers.find((entry) => entry.tier === tier.value)?.thresholdValue ?? 0,
    })),
  };
}

function validateBadges(badges: BadgeDraft[]) {
  for (const badge of badges) {
    for (let index = 1; index < badge.tiers.length; index += 1) {
      const previous = badge.tiers[index - 1]?.thresholdValue ?? 0;
      const current = badge.tiers[index]?.thresholdValue ?? 0;
      if (current <= previous) {
        return `Os níveis de "${badge.name}" devem ser crescentes (${TIERS[index - 1]?.label} < ${TIERS[index]?.label}).`;
      }
    }
  }

  return null;
}
