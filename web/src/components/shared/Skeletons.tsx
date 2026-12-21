import type { ReactNode } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

type SkeletonFrameProps = {
  label: string;
  className?: string;
  children: ReactNode;
};

// Moldura acessível: esqueleto pulsante escondido de leitores + aviso de carregamento para SR.
function SkeletonFrame({ label, className, children }: SkeletonFrameProps) {
  return (
    <div role="status" aria-live="polite" className={className}>
      <span className="sr-only">{label}</span>
      <div aria-hidden>{children}</div>
    </div>
  );
}

// Shell com visual do Card real (borda + fundo), evitando bloco solto "fantasia".
function SkeletonCard({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn('overflow-hidden rounded-xl border border-border bg-card shadow-sm', className)}>
      {children}
    </div>
  );
}

type SkeletonVariantProps = { label?: string };

export function RankingSkeleton({ label = 'Carregando ranking...' }: SkeletonVariantProps) {
  return (
    <SkeletonFrame label={label} className="space-y-3">
      <Skeleton className="h-11 w-full rounded-xl" />
      <SkeletonCard className="p-3">
        <div className="space-y-3">
          <Skeleton className="h-3 w-32" />
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="flex items-center gap-2">
              <Skeleton className="size-6 shrink-0 rounded-full" />
              <Skeleton className="h-3.5 flex-1" />
              {Array.from({ length: 6 }).map((__, column) => (
                <Skeleton key={column} className="h-3 w-5 shrink-0" />
              ))}
            </div>
          ))}
        </div>
      </SkeletonCard>
    </SkeletonFrame>
  );
}

function MatchCardSkeletonBlock() {
  return (
    <SkeletonCard>
      <div className="border-b border-border/60 px-4 py-3">
        <Skeleton className="h-2.5 w-44" />
      </div>
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-4 py-5">
        <div className="flex flex-col gap-1.5">
          <Skeleton className="size-11 rounded-full" />
          <Skeleton className="h-2.5 w-12" />
        </div>
        <div className="flex flex-col items-center gap-2">
          <Skeleton className="h-8 w-24" />
          <Skeleton className="h-4 w-16 rounded-full" />
        </div>
        <div className="flex flex-col items-end gap-1.5">
          <Skeleton className="size-11 rounded-full" />
          <Skeleton className="h-2.5 w-12" />
        </div>
      </div>
      <div className="border-t border-border/60 px-4 py-2.5">
        <Skeleton className="mx-auto h-2.5 w-40" />
      </div>
      <div className="border-t border-border/60 px-4 py-2.5">
        <Skeleton className="mx-auto h-2.5 w-24" />
      </div>
    </SkeletonCard>
  );
}

export function MatchListSkeleton({ label = 'Carregando partidas...' }: SkeletonVariantProps) {
  return (
    <SkeletonFrame label={label} className="space-y-4">
      <div className="space-y-4">
        <MatchCardSkeletonBlock />
        <MatchCardSkeletonBlock />
        <MatchCardSkeletonBlock />
      </div>
    </SkeletonFrame>
  );
}

export function StatsSkeleton({ label = 'Carregando estatísticas...' }: SkeletonVariantProps) {
  // Filtros ficam fora: renderizam junto, independentes do carregamento das stats.
  // Layout espelha a página real: cards empilhados em coluna única.
  return (
    <SkeletonFrame label={label} className="space-y-4">
      <SkeletonCard>
        <div className="space-y-3 p-4">
          <Skeleton className="h-3 w-28" />
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="flex items-center justify-between gap-3">
              <Skeleton className="h-3 flex-1" />
              <Skeleton className="h-3 w-8 shrink-0" />
              <Skeleton className="h-3 flex-1" />
            </div>
          ))}
        </div>
      </SkeletonCard>

      <SkeletonCard>
        <div className="space-y-3 p-4">
          <Skeleton className="h-3 w-32" />
          <Skeleton className="h-16 w-full" />
          <div className="grid grid-cols-3 gap-2">
            <Skeleton className="h-12 rounded-lg" />
            <Skeleton className="h-12 rounded-lg" />
            <Skeleton className="h-12 rounded-lg" />
          </div>
        </div>
      </SkeletonCard>

      <SkeletonCard>
        <div className="space-y-3 p-4">
          <Skeleton className="h-3 w-36" />
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="flex items-center gap-2.5">
              <Skeleton className="size-6 shrink-0 rounded-full" />
              <Skeleton className="h-3 flex-1" />
              <Skeleton className="h-3 w-8 shrink-0" />
            </div>
          ))}
        </div>
      </SkeletonCard>
    </SkeletonFrame>
  );
}

export function SettingsSkeleton({ label = 'Carregando configurações...' }: SkeletonVariantProps) {
  return (
    <SkeletonFrame label={label}>
      <SkeletonCard className="divide-y divide-border/70">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="flex items-center gap-3 px-4 py-3.5">
            <Skeleton className="size-9 rounded-lg" />
            <div className="min-w-0 flex-1 space-y-1.5">
              <Skeleton className="h-3.5 w-28" />
              <Skeleton className="h-2.5 w-44" />
            </div>
            <Skeleton className="size-4 rounded" />
          </div>
        ))}
      </SkeletonCard>
    </SkeletonFrame>
  );
}

type DetailSkeletonProps = {
  label: string;
  rows?: number;
  className?: string;
};

// Corpo genérico de card/dialog: título + linhas com avatar.
export function DetailSkeleton({ label, rows = 3, className }: DetailSkeletonProps) {
  return (
    <SkeletonFrame label={label} className={className}>
      <SkeletonCard className="p-4">
        <div className="space-y-3">
          <Skeleton className="h-3.5 w-1/3" />
          {Array.from({ length: rows }).map((_, index) => (
            <div key={index} className="flex items-center gap-2.5">
              <Skeleton className="size-7 shrink-0 rounded-full" />
              <Skeleton className="h-3 flex-1" />
            </div>
          ))}
        </div>
      </SkeletonCard>
    </SkeletonFrame>
  );
}

export function PageSkeleton({ label = 'Carregando tela...' }: SkeletonVariantProps) {
  return (
    <SkeletonFrame label={label} className="space-y-4">
      <div className="space-y-2">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-3 w-56" />
      </div>
      <Skeleton className="h-11 w-full rounded-xl" />
      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, index) => (
          <SkeletonCard key={index} className="p-4">
            <div className="space-y-2.5">
              <Skeleton className="h-3 w-1/3" />
              <Skeleton className="h-3 w-2/3" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          </SkeletonCard>
        ))}
      </div>
    </SkeletonFrame>
  );
}

type AuthSkeletonProps = {
  label?: string;
  /** Nº de campos de formulário (login = 0, onboarding = 3). */
  fields?: number;
};

// Bootstrap de sessão nas telas de auth: espelha o card central (ícone + título + campos + botão).
export function AuthSkeleton({ label = 'Verificando sessão...', fields = 3 }: AuthSkeletonProps) {
  return (
    <SkeletonFrame label={label}>
      <SkeletonCard className="w-full max-w-md p-4">
        <div className="flex flex-col items-center gap-2 pb-4">
          <Skeleton className="size-12 rounded-xl" />
          <Skeleton className="mt-1 h-5 w-44" />
          <Skeleton className="h-3 w-56" />
        </div>
        <div className="space-y-3 border-t border-border/60 pt-4">
          {Array.from({ length: fields }).map((_, index) => (
            <Skeleton key={index} className="h-11 w-full rounded-xl" />
          ))}
          <Skeleton className="h-11 w-full rounded-xl" />
        </div>
      </SkeletonCard>
    </SkeletonFrame>
  );
}
