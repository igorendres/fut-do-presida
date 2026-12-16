import { zodResolver } from '@hookform/resolvers/zod';
import { Camera, Check, Loader2, Trash2, UserRound } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { EmptyState } from '@/components/shared/DataState';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { updatePlayerProfile, uploadPlayerAvatar } from '@/lib/api';
import { notifyDataChanged } from '@/lib/data-events';
import { getInitials } from '@/lib/format';
import { readImageAsDataUrl } from '@/lib/image';
import type { Player, PlayerPosition } from '@/types/api';

const POSITIONS: Array<{ value: PlayerPosition; label: string }> = [
  { value: 'GOL', label: 'Goleiro' },
  { value: 'ZAG', label: 'Zagueiro' },
  { value: 'LAT', label: 'Lateral' },
  { value: 'VOL', label: 'Volante' },
  { value: 'MEI', label: 'Meia' },
  { value: 'ATA', label: 'Atacante' },
];

const profileSchema = z.object({
  name: z.string().trim().min(2, 'Nome muito curto').max(80, 'Nome muito longo'),
  nickname: z.string().trim().max(40, 'Apelido muito longo'),
  position: z.enum(['GOL', 'ZAG', 'LAT', 'VOL', 'MEI', 'ATA']),
});

type ProfileValues = z.infer<typeof profileSchema>;

type ProfileDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  player: Player | null;
  loading?: boolean;
};

export function ProfileDialog({ open, onOpenChange, player, loading = false }: ProfileDialogProps) {
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [photoRemoved, setPhotoRemoved] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const form = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: player?.name ?? '',
      nickname: player?.nickname ?? '',
      position: player?.position ?? 'MEI',
    },
  });

  useEffect(() => {
    if (!open || !player) {
      return;
    }

    form.reset({
      name: player.name,
      nickname: player.nickname ?? '',
      position: player.position,
    });
    setAvatarUrl(player.avatarUrl);
    setPendingFile(null);
    setPhotoRemoved(false);
    setError(null);
    setSaved(false);
  }, [open, player, form]);

  async function handleFile(file: File | undefined) {
    if (!file) {
      return;
    }

    setProcessing(true);
    setError(null);

    try {
      // Validação front: só JPG/PNG/WEBP até 2 MB (readImageAsDataUrl lança erro).
      setAvatarUrl(await readImageAsDataUrl(file));
      setPendingFile(file);
      setPhotoRemoved(false);
    } catch (fileError) {
      setError(fileError instanceof Error ? fileError.message : 'Falha ao processar imagem');
    } finally {
      setProcessing(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  }

  async function handleSubmit(values: ProfileValues) {
    if (!player) {
      return;
    }

    setError(null);

    try {
      if (pendingFile) {
        // Validação back + upload para o Supabase Storage acontecem na API.
        await uploadPlayerAvatar(player.id, pendingFile);
      }

      await updatePlayerProfile(player.id, {
        name: values.name,
        nickname: values.nickname.trim() || null,
        avatarUrl: pendingFile ? undefined : photoRemoved ? null : undefined,
        position: values.position,
      });
      setPendingFile(null);
      setPhotoRemoved(false);
      setSaved(true);
      notifyDataChanged();
      onOpenChange(false);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Não foi possível salvar o perfil');
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Meu perfil</DialogTitle>
          <DialogDescription>Atualize sua foto, nome, apelido e posição.</DialogDescription>
        </DialogHeader>

        {loading && !player ? (
          <div className="space-y-4 py-4">
            <div className="flex items-center gap-3">
              <Skeleton className="size-16 rounded-full" />
              <Skeleton className="h-9 w-28" />
            </div>
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : !player ? (
          <EmptyState
            title="Jogador não encontrado"
            description="Não foi possível identificar o jogador ativo."
            icon={UserRound}
          />
        ) : (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-5">
              <section className="space-y-2.5 rounded-xl border border-border bg-secondary/20 p-3">
                <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">Foto</p>
                <div className="flex items-center gap-3">
                  <Avatar className="size-16 border border-border">
                    {avatarUrl ? <AvatarImage src={avatarUrl} alt="" /> : null}
                    <AvatarFallback className="bg-secondary text-lg font-bold">
                      {getInitials(player.name)}
                    </AvatarFallback>
                  </Avatar>

                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="sr-only"
                      onChange={(event) => handleFile(event.target.files?.[0])}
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
                      Alterar foto
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="gap-1.5 text-destructive hover:text-destructive"
                      disabled={!avatarUrl || processing}
                      onClick={() => {
                        setAvatarUrl(null);
                        setPendingFile(null);
                        setPhotoRemoved(true);
                      }}
                    >
                      <Trash2 className="size-3.5" />
                      Remover
                    </Button>
                  </div>
                </div>
                <p className="text-[10px] text-muted-foreground">
                  JPG, PNG ou WEBP até 2 MB. A foto é enviada para o Supabase Storage ao salvar.
                </p>
              </section>

              <section className="space-y-3">
                <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">Dados</p>

                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nome</FormLabel>
                      <FormControl>
                        <Input placeholder="Seu nome completo" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="nickname"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Apelido</FormLabel>
                      <FormControl>
                        <Input placeholder="Como você é chamado" maxLength={40} {...field} />
                      </FormControl>
                      <div className="flex items-center justify-between">
                        <FormMessage />
                        <span className="text-[10px] text-muted-foreground">{field.value.length}/40</span>
                      </div>
                    </FormItem>
                  )}
                />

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
                            <SelectItem key={position.value} value={position.value}>
                              {position.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </section>

              {error ? <p className="text-xs font-medium text-destructive">{error}</p> : null}
              {saved ? (
                <p className="flex items-center gap-1 text-xs font-medium text-emerald-400">
                  <Check className="size-3.5" /> Perfil salvo.
                </p>
              ) : null}

              <DialogFooter>
                <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
                  Cancelar
                </Button>
                <Button type="submit" disabled={form.formState.isSubmitting || processing}>
                  {form.formState.isSubmitting ? <Loader2 className="size-4 animate-spin" /> : null}
                  Salvar
                </Button>
              </DialogFooter>
            </form>
          </Form>
        )}
      </DialogContent>
    </Dialog>
  );
}
