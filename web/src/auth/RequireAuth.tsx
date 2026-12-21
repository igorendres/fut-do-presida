import { Loader2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { ErrorState } from '@/components/shared/DataState';
import { useAuth } from './AuthProvider';

function FullPageLoader() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-background">
      <Loader2 className="size-6 animate-spin text-muted-foreground" aria-label="Carregando" />
    </div>
  );
}

// Protege rotas logadas: sem sessão -> /login; sem jogador vinculado -> /onboarding.
export function RequireAuth({ children }: { children: ReactNode }) {
  const { session, authLoading, player, meLoading, meError, refreshMe } = useAuth();

  if (authLoading || (session && meLoading && !player && !meError)) {
    return <FullPageLoader />;
  }

  if (!session) {
    return <Navigate to="/login" replace />;
  }

  if (meError) {
    return (
      <div className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center bg-background px-4 py-8">
        <ErrorState message={meError} onRetry={() => void refreshMe()} />
      </div>
    );
  }

  if (!player) {
    return <Navigate to="/onboarding" replace />;
  }

  return <>{children}</>;
}

// Rotas de login só fazem sentido sem perfil vinculado.
export function RequireGuest({ children }: { children: ReactNode }) {
  const { session, authLoading, player, meLoading } = useAuth();

  if (authLoading) {
    return <FullPageLoader />;
  }

  if (!session) {
    return <>{children}</>;
  }

  if (meLoading && !player) {
    return <FullPageLoader />;
  }

  return <Navigate to={player ? '/' : '/onboarding'} replace />;
}

// Onboarding exige sessão e ainda sem jogador vinculado.
export function RequireOnboarding({ children }: { children: ReactNode }) {
  const { session, authLoading, player, meLoading, meError, refreshMe } = useAuth();

  if (authLoading || (session && meLoading && !player && !meError)) {
    return <FullPageLoader />;
  }

  if (!session) {
    return <Navigate to="/login" replace />;
  }

  if (meError) {
    return (
      <div className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center bg-background px-4 py-8">
        <ErrorState message={meError} onRetry={() => void refreshMe()} />
      </div>
    );
  }

  if (player) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}
