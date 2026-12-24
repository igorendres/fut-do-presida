import { Camera, Check, Loader2, Shield, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState, type RefObject } from 'react';
import { z } from 'zod';
import { EmptyState } from '@/components/shared/DataState';
import { useTheme } from '@/components/theme/ThemeProvider';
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
import { useAction } from '@/hooks/use-action';
import { updateGroupTeams } from '@/lib/api';
import { notifyDataChanged } from '@/lib/data-events';
import { readImageAsDataUrl } from '@/lib/image';
import { readableTeamColor, teamBackgroundColor, teamBorderColor } from '@/lib/team-color';
import { cn } from '@/lib/utils';
import type { Group } from '@/types/api';

type TeamDraft = {
  name: string;
  color: string;
  logoUrl: string | null;
};

const teamSchema = z.object({
  name: z.string().trim().min(2, 'Nome muito curto').max(40, 'Nome muito longo'),
  color: z
    .string()
    .trim()
    .regex(/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, 'Use uma cor hexadecimal (#RRGGBB)'),
  logoUrl: z.string().nullable(),
});

type TeamsDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  group: Group | null;
  loading?: boolean;
};

export function TeamsDialog({ open, onOpenChange, group, loading = false }: TeamsDialogProps) {
  const { run, pending } = useAction();
  const [primary, setPrimary] = useState<TeamDraft>({ name: 'Branco', color: '#FFFFFF', logoUrl: null });
  const [secondary, setSecondary] = useState<TeamDraft>({ name: 'Preto', color: '#DAA520', logoUrl: null });
  const [processingTeam, setProcessingTeam] = useState<'PRIMARY' | 'SECONDARY' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const primaryFileRef = useRef<HTMLInputElement>(null);
  const secondaryFileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open || !group) {
      return;
    }

    setPrimary({
      name: group.primaryTeamName,
      color: group.primaryTeamColor,
      logoUrl: group.primaryTeamLogoUrl,
    });
    setSecondary({
      name: group.secondaryTeamName,
      color: group.secondaryTeamColor,
      logoUrl: group.secondaryTeamLogoUrl,
    });
    setError(null);
  }, [open, group]);

  async function handleLogo(team: 'PRIMARY' | 'SECONDARY', file: File | undefined) {
    if (!file) {
      return;
    }

    setProcessingTeam(team);
    setError(null);

    try {
      const logoUrl = await readImageAsDataUrl(file);
      if (team === 'PRIMARY') {
        setPrimary((current) => ({ ...current, logoUrl }));
      } else {
        setSecondary((current) => ({ ...current, logoUrl }));
      }
    } catch (fileError) {
      setError(fileError instanceof Error ? fileError.message : 'Falha ao processar imagem');
    } finally {
      setProcessingTeam(null);
      if (primaryFileRef.current) {
        primaryFileRef.current.value = '';
      }
      if (secondaryFileRef.current) {
        secondaryFileRef.current.value = '';
      }
    }
  }

  async function handleSave() {
    if (!group) {
      return;
    }

    const primaryResult = teamSchema.safeParse(primary);
    const secondaryResult = teamSchema.safeParse(secondary);
    const issue = primaryResult.success ? secondaryResult.error?.issues[0] : primaryResult.error.issues[0];

    if (issue) {
      setError(issue.message);
      return;
    }

    setError(null);

    const result = await run(
      () =>
        updateGroupTeams(group.id, {
          primaryTeamName: primary.name.trim(),
          primaryTeamColor: primary.color,
          primaryTeamLogoUrl: primary.logoUrl,
          secondaryTeamName: secondary.name.trim(),
          secondaryTeamColor: secondary.color,
          secondaryTeamLogoUrl: secondary.logoUrl,
        }),
      { successMessage: 'Configurações de times salvas.' },
    );

    if (result.ok) {
      notifyDataChanged();
      onOpenChange(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Times</DialogTitle>
          <DialogDescription>
            Personalize nomes, cores e escudos. As cores são aplicadas em todo o app ao salvar.
          </DialogDescription>
        </DialogHeader>

        {loading && !group ? (
          <div className="space-y-3 py-2">
            <Skeleton className="h-40 w-full rounded-xl" />
            <Skeleton className="h-40 w-full rounded-xl" />
          </div>
        ) : !group ? (
          <EmptyState
            title="Grupo não encontrado"
            description="Ative um grupo para personalizar os times."
            icon={Shield}
          />
        ) : (
          <>
            <div className="max-h-[56dvh] space-y-4 overflow-y-auto pr-1">
              <TeamEditor
                title="Time Principal"
                draft={primary}
                onChange={setPrimary}
                fileInputRef={primaryFileRef}
                processing={processingTeam === 'PRIMARY'}
                onPickLogo={(file) => handleLogo('PRIMARY', file)}
              />
              <TeamEditor
                title="Time Secundário"
                draft={secondary}
                onChange={setSecondary}
                fileInputRef={secondaryFileRef}
                processing={processingTeam === 'SECONDARY'}
                onPickLogo={(file) => handleLogo('SECONDARY', file)}
              />
            </div>

            {error ? <p className="text-xs font-medium text-destructive">{error}</p> : null}

            <DialogFooter className="border-t border-border/60 pt-3">
              <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
                Cancelar
              </Button>
              <Button type="button" onClick={() => void handleSave()} disabled={pending || processingTeam !== null}>
                {pending ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
                Salvar
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

type TeamEditorProps = {
  title: string;
  draft: TeamDraft;
  onChange: (draft: TeamDraft) => void;
  fileInputRef: RefObject<HTMLInputElement | null>;
  processing: boolean;
  onPickLogo: (file: File | undefined) => void;
};

function TeamEditor({ title, draft, onChange, fileInputRef, processing, onPickLogo }: TeamEditorProps) {
  const { theme } = useTheme();

  return (
    <section className="space-y-3 rounded-xl border border-border bg-secondary/20 p-3">
      <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide">
        <span
          className="size-2.5 shrink-0 rounded-full border border-border"
          style={{ backgroundColor: draft.color }}
        />
        {title}
      </p>

      <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
        <div className="space-y-1.5">
          <Label htmlFor={`${title}-name`}>Nome</Label>
          <Input
            id={`${title}-name`}
            value={draft.name}
            maxLength={40}
            onChange={(event) => onChange({ ...draft, name: event.target.value })}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor={`${title}-color`}>Cor</Label>
          <div className="flex items-center gap-2">
            <input
              id={`${title}-color`}
              type="color"
              value={toPickerColor(draft.color)}
              onChange={(event) => onChange({ ...draft, color: event.target.value.toUpperCase() })}
              className="size-10 shrink-0 cursor-pointer rounded-lg border border-border bg-card p-1"
              aria-label={`Cor do ${title}`}
            />
            <Input
              value={draft.color}
              maxLength={7}
              className="w-32 font-mono text-base uppercase"
              onChange={(event) => onChange({ ...draft, color: event.target.value })}
              aria-label={`Código hex do ${title}`}
            />
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <span
          className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border"
          style={{
            borderColor: teamBorderColor(draft.color, theme),
            backgroundColor: teamBackgroundColor(draft.color, theme),
            color: readableTeamColor(draft.color, theme),
          }}
        >
          {draft.logoUrl ? (
            <img src={draft.logoUrl} alt={`Escudo do ${title}`} className="size-full object-cover" />
          ) : (
            <Shield className="size-7" />
          )}
        </span>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={(event) => onPickLogo(event.target.files?.[0])}
          />
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="gap-1.5"
            disabled={processing}
            onClick={() => fileInputRef.current?.click()}
          >
            {processing ? <Loader2 className="size-3.5 animate-spin" /> : <Camera className="size-3.5" />}
            Trocar imagem
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className={cn('gap-1.5 text-destructive hover:text-destructive')}
            disabled={!draft.logoUrl || processing}
            onClick={() => onChange({ ...draft, logoUrl: null })}
          >
            <Trash2 className="size-3.5" />
            Remover
          </Button>
        </div>
      </div>
      <p className="text-[10px] text-muted-foreground">JPG, PNG ou WEBP até 2 MB. Reduzido para 256×256.</p>
    </section>
  );
}

function toPickerColor(color: string) {
  return /^#[0-9a-fA-F]{6}$/.test(color) ? color : '#FFFFFF';
}
