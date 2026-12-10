import { Suspense, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { RouteFallback } from '@/components/shared/RouteFallback';
import { useAsyncData } from '@/hooks/use-async-data';
import { getActiveGroup } from '@/lib/api';
import { BottomNav } from './BottomNav';
import { TopHeader } from './TopHeader';

export function AppShell() {
  const { data: group } = useAsyncData(() => getActiveGroup(), []);

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--team-primary', group?.primaryTeamColor ?? '#FFFFFF');
    root.style.setProperty('--team-secondary', group?.secondaryTeamColor ?? '#DAA520');
    root.style.setProperty('--team-primary-name', group?.primaryTeamName ?? 'Branco');
    root.style.setProperty('--team-secondary-name', group?.secondaryTeamName ?? 'Preto');
    root.style.setProperty('--team-primary-logo', group?.primaryTeamLogoUrl ? `url("${group.primaryTeamLogoUrl}")` : 'none');
    root.style.setProperty(
      '--team-secondary-logo',
      group?.secondaryTeamLogoUrl ? `url("${group.secondaryTeamLogoUrl}")` : 'none',
    );
  }, [group]);

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <TopHeader group={group} />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pb-28 pt-4">
        <Suspense fallback={<RouteFallback />}>
          <Outlet />
        </Suspense>
      </main>
      <BottomNav />
    </div>
  );
}
