import { Loader2, Trophy } from 'lucide-react';
import { useState, type SVGProps } from 'react';
import { useAuth } from '@/auth/AuthProvider';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { SUPABASE_CONFIGURED } from '@/lib/supabase';

function GoogleIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden {...props}>
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1Z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.1A6.6 6.6 0 0 1 5.5 12c0-.73.13-1.44.34-2.1V7.06H2.18A11 11 0 0 0 1 12c0 1.77.43 3.45 1.18 4.94l3.66-2.84Z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15A11 11 0 0 0 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52Z"
      />
    </svg>
  );
}

export function LoginPage() {
  const { signInWithGoogle } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleLogin() {
    setLoading(true);
    setError(null);
    try {
      await signInWithGoogle();
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : 'Falha ao iniciar login');
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-background px-4 py-10">
      <Card className="w-full max-w-sm">
        <CardHeader className="items-center text-center">
          <span className="mb-1 flex size-12 items-center justify-center rounded-xl border border-border bg-card text-primary">
            <Trophy className="size-6" />
          </span>
          <CardTitle className="text-xl font-black uppercase tracking-tight">Fut do Presida</CardTitle>
          <CardDescription>Entre para ver o ranking, as partidas e o seu perfil.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <Button type="button" onClick={() => void handleLogin()} disabled={loading || !SUPABASE_CONFIGURED}>
            {loading ? <Loader2 className="size-4 animate-spin" /> : <GoogleIcon data-icon="inline-start" />}
            Entrar com Google
          </Button>

          {!SUPABASE_CONFIGURED ? (
            <p className="text-center text-xs font-medium text-destructive">
              Supabase não configurado: defina VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY.
            </p>
          ) : null}

          {error ? <p className="text-center text-xs font-medium text-destructive">{error}</p> : null}
        </CardContent>
      </Card>
    </div>
  );
}
