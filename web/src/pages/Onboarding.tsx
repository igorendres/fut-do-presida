import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, UserPlus, UserRoundCheck, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { useAuth } from '@/auth/AuthProvider';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ApiError, linkPlayer, onboard } from '@/lib/api';

const ONBOARDING_POSITIONS = [
  { value: 'GOL', label: 'Goleiro' },
  { value: 'ZAG', label: 'Zagueiro' },
  { value: 'LAT', label: 'Lateral' },
  { value: 'MEI', label: 'Meia' },
  { value: 'ATA', label: 'Atacante' },
] as const;

const onboardingSchema = z.object({
  name: z.string().trim().min(2, 'Nome muito curto').max(80, 'Nome muito longo'),
  nickname: z.string().trim().min(2, 'Apelido muito curto').max(40, 'Apelido muito longo'),
  position: z.enum(['GOL', 'ZAG', 'LAT', 'MEI', 'ATA'], { message: 'Selecione sua posição' }),
});

type OnboardingValues = z.infer<typeof onboardingSchema>;

type LinkCandidate = {
  playerId: string;
  name: string;
  position: string;
  hasEmail: boolean;
};

function parseLinkCandidate(details: unknown): LinkCandidate | null {
  if (!details || typeof details !== 'object') {
    return null;
  }
  const candidate = details as Partial<LinkCandidate> & { needsLink?: boolean };
  if (!candidate.needsLink || typeof candidate.playerId !== 'string') {
    return null;
  }
  return {
    playerId: candidate.playerId,
    name: candidate.name ?? 'este jogador',
    position: candidate.position ?? '',
    hasEmail: Boolean(candidate.hasEmail),
  };
}

export function OnboardingPage() {
  const navigate = useNavigate();
  const { email, refreshMe } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [linkCandidate, setLinkCandidate] = useState<LinkCandidate | null>(null);
  const [ignoredPlayerId, setIgnoredPlayerId] = useState<string | null>(null);
  const lastValuesRef = useRef<OnboardingValues | null>(null);

  const form = useForm<OnboardingValues>({
    resolver: zodResolver(onboardingSchema),
    defaultValues: { name: '', nickname: '' },
  });

  async function handleSubmit(values: OnboardingValues) {
    lastValuesRef.current = values;
    setError(null);
    try {
      await onboard({ ...values, ignorePlayerId: ignoredPlayerId ?? undefined });
      await refreshMe();
      navigate('/', { replace: true });
    } catch (submitError) {
      const candidate =
        submitError instanceof ApiError && submitError.status === 409
          ? parseLinkCandidate(submitError.details)
          : null;
      if (candidate) {
        setLinkCandidate(candidate);
        return;
      }
      setError(submitError instanceof Error ? submitError.message : 'Não foi possível criar o perfil');
    }
  }

  async function handleLink() {
    if (!linkCandidate) {
      return;
    }
    setError(null);
    try {
      await linkPlayer(linkCandidate.playerId);
      await refreshMe();
      navigate('/', { replace: true });
    } catch (linkError) {
      setError(linkError instanceof Error ? linkError.message : 'Não foi possível vincular o perfil');
    }
  }

  async function handleNotMe() {
    if (!linkCandidate) {
      return;
    }
    setIgnoredPlayerId(linkCandidate.playerId);
    setLinkCandidate(null);
    if (lastValuesRef.current) {
      await form.handleSubmit(handleSubmit)(lastValuesRef.current);
    }
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-background px-4 py-10">
      <Card className="w-full max-w-md">
        <CardHeader className="items-center text-center">
          <span className="mb-1 flex size-12 items-center justify-center rounded-xl border border-border bg-card text-primary">
            <UserPlus className="size-6" />
          </span>
          <CardTitle className="text-xl font-black uppercase tracking-tight">Criar seu perfil</CardTitle>
          <CardDescription>Últimos dados para vincular sua conta ao time.</CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleSubmit)} className="flex flex-col gap-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nome</FormLabel>
                    <FormControl>
                      <Input placeholder="Seu nome completo" autoComplete="name" {...field} />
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
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormItem>
                <FormLabel>E-mail</FormLabel>
                <FormControl>
                  <Input value={email ?? ''} readOnly disabled aria-readonly />
                </FormControl>
                <p className="text-xs text-muted-foreground">E-mail da sua conta Google.</p>
              </FormItem>

              <FormField
                control={form.control}
                name="position"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Posição</FormLabel>
                    <Select value={field.value ?? ''} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Selecione sua posição" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {ONBOARDING_POSITIONS.map((position) => (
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

              {linkCandidate ? (
                <div className="flex flex-col gap-2 rounded-xl border border-border bg-secondary/40 p-3">
                  <div className="flex items-start gap-2 text-sm">
                    <UserRoundCheck className="mt-0.5 size-4 shrink-0 text-primary" />
                    <p>
                      {linkCandidate.hasEmail ? (
                        <>
                          Encontramos <strong>{linkCandidate.name}</strong> no histórico, mas esse perfil já está
                          vinculado a outra conta. Use outro nome ou apelido.
                        </>
                      ) : (
                        <>
                          Encontramos <strong>{linkCandidate.name}</strong>
                          {linkCandidate.position ? ` (${linkCandidate.position})` : ''} no histórico. É você?
                        </>
                      )}
                    </p>
                  </div>
                  {linkCandidate.hasEmail ? (
                    <Button type="button" size="sm" variant="outline" onClick={() => setLinkCandidate(null)}>
                      <X data-icon="inline-start" />
                      Usar outro nome
                    </Button>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      <Button type="button" size="sm" onClick={() => void handleLink()}>
                        <UserRoundCheck data-icon="inline-start" />
                        Sim, vincular e entrar
                      </Button>
                      <Button type="button" size="sm" variant="ghost" onClick={() => void handleNotMe()}>
                        Não sou eu
                      </Button>
                    </div>
                  )}
                </div>
              ) : null}

              {error ? <p className="text-xs font-medium text-destructive">{error}</p> : null}

              <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting ? <Loader2 className="size-4 animate-spin" /> : null}
                Concluir cadastro
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
