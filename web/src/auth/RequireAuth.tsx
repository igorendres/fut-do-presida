import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { ErrorState } from '@/components/shared/DataState';
import { AuthSkeleton } from '@/components/shared/Skeletons';
import { useAuth } from './AuthProvider';

// Espelha a tela de destino: login (botão só) vs onboarding (campos + botão).
function FullPageLoader({ fields = 3 }: { fields?: number }) {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-background px-4 py-10">
      <AuthSkeleton fields={fields} />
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
    return <FullPageLoader fields={0} />;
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
