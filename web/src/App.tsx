import { lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '@/auth/AuthProvider';
import { RequireAuth, RequireGuest, RequireOnboarding } from '@/auth/RequireAuth';
import { FeedbackProvider } from '@/components/feedback/FeedbackProvider';
import { AppShell } from '@/components/layout/AppShell';
import { ThemeProvider } from '@/components/theme/ThemeProvider';

const RankingPage = lazy(() => import('@/pages/Ranking').then((module) => ({ default: module.RankingPage })));
const PartidasPage = lazy(() => import('@/pages/Partidas').then((module) => ({ default: module.PartidasPage })));
const PartidaEditarPage = lazy(() =>
  import('@/pages/PartidaEditar').then((module) => ({ default: module.PartidaEditarPage })),
);
const EstatisticasPage = lazy(() =>
  import('@/pages/Estatisticas').then((module) => ({ default: module.EstatisticasPage })),
);
const ConfiguracoesPage = lazy(() =>
  import('@/pages/Configuracoes').then((module) => ({ default: module.ConfiguracoesPage })),
);
const LoginPage = lazy(() => import('@/pages/Login').then((module) => ({ default: module.LoginPage })));
const OnboardingPage = lazy(() =>
  import('@/pages/Onboarding').then((module) => ({ default: module.OnboardingPage })),
);

export function App() {
  return (
    <ThemeProvider>
      <FeedbackProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route
                path="/login"
                element={
                  <RequireGuest>
                    <LoginPage />
                  </RequireGuest>
                }
              />
              <Route
                path="/onboarding"
                element={
                  <RequireOnboarding>
                    <OnboardingPage />
                  </RequireOnboarding>
                }
              />
              <Route
                element={
                  <RequireAuth>
                    <AppShell />
                  </RequireAuth>
                }
              >
                <Route index element={<RankingPage />} />
                <Route path="partidas" element={<PartidasPage />} />
                <Route path="partidas/:id" element={<PartidaEditarPage />} />
                <Route path="estatisticas" element={<EstatisticasPage />} />
                <Route path="configuracoes" element={<ConfiguracoesPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </FeedbackProvider>
    </ThemeProvider>
  );
}
