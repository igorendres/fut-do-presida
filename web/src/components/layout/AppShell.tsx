import { Suspense, useEffect, useRef } from 'react';
import { Outlet, useLocation, useNavigationType } from 'react-router-dom';
import { RouteFallback } from '@/components/shared/RouteFallback';
import { useTheme } from '@/components/theme/ThemeProvider';
import { useAsyncData } from '@/hooks/use-async-data';
import { getActiveGroup } from '@/lib/api';
import { readableTeamColor } from '@/lib/team-color';
import { BottomNav } from './BottomNav';
import { TopHeader } from './TopHeader';

export function AppShell() {
  const { data: group } = useAsyncData(() => getActiveGroup(), []);
  const { key: locationKey } = useLocation();
  const navigationType = useNavigationType();
  const { theme } = useTheme();
  const mainRef = useRef<HTMLElement>(null);
  const isFirstRender = useRef(true);
  const scrollPositionsRef = useRef(new Map<string, number>());
  const prevLocationKeyRef = useRef(locationKey);

  useEffect(() => {
    const root = document.documentElement;
    const primaryColor = group?.primaryTeamColor ?? '#FFFFFF';
    const secondaryColor = group?.secondaryTeamColor ?? '#DAA520';
    root.style.setProperty('--team-primary', primaryColor);
    root.style.setProperty('--team-secondary', secondaryColor);
    // Variação legível por tema (ex.: time Branco vira tinta escura no claro).
    root.style.setProperty('--team-primary-ink', readableTeamColor(primaryColor, theme));
    root.style.setProperty('--team-secondary-ink', readableTeamColor(secondaryColor, theme));
    root.style.setProperty('--team-primary-name', group?.primaryTeamName ?? 'Branco');
    root.style.setProperty('--team-secondary-name', group?.secondaryTeamName ?? 'Preto');
    root.style.setProperty('--team-primary-logo', group?.primaryTeamLogoUrl ? `url("${group.primaryTeamLogoUrl}")` : 'none');
    root.style.setProperty(
      '--team-secondary-logo',
      group?.secondaryTeamLogoUrl ? `url("${group.secondaryTeamLogoUrl}")` : 'none',
    );
  }, [group, theme]);

  // Troca de rota: restaura posição em "voltar", volta ao topo em navegação nova e move o foco para o conteúdo.
  useEffect(() => {
    scrollPositionsRef.current.set(prevLocationKeyRef.current, window.scrollY);
    const savedPosition = navigationType === 'POP' ? scrollPositionsRef.current.get(locationKey) : undefined;
    window.scrollTo(0, savedPosition ?? 0);

    if (isFirstRender.current) {
      isFirstRender.current = false;
    } else {
      mainRef.current?.focus({ preventScroll: true });
    }

    prevLocationKeyRef.current = locationKey;
  }, [locationKey, navigationType]);

  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip bg-background">
      <a
        href="#main-content"
        className="sr-only z-[100] rounded-lg border border-primary/40 bg-card px-4 py-2 text-sm font-semibold text-primary focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Pular para o conteúdo
      </a>
      <TopHeader group={group} />
      <main
        id="main-content"
        ref={mainRef}
        tabIndex={-1}
        className="mx-auto w-full max-w-3xl flex-1 px-4 pb-28 pt-4 outline-none"
      >
        <Suspense fallback={<RouteFallback />}>
          <Outlet />
        </Suspense>
      </main>
      <BottomNav />
    </div>
  );
}
