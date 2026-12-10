import { lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';

const RankingPage = lazy(() => import('@/pages/Ranking').then((module) => ({ default: module.RankingPage })));
const PartidasPage = lazy(() => import('@/pages/Partidas').then((module) => ({ default: module.PartidasPage })));
const EstatisticasPage = lazy(() =>
  import('@/pages/Estatisticas').then((module) => ({ default: module.EstatisticasPage })),
);
const ConfiguracoesPage = lazy(() =>
  import('@/pages/Configuracoes').then((module) => ({ default: module.ConfiguracoesPage })),
);

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<RankingPage />} />
          <Route path="partidas" element={<PartidasPage />} />
          <Route path="estatisticas" element={<EstatisticasPage />} />
          <Route path="configuracoes" element={<ConfiguracoesPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
