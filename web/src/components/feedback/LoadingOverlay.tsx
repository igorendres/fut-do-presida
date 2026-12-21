import { Loader2 } from 'lucide-react';

type LoadingOverlayProps = {
  visible: boolean;
};

// Spinner grande + backdrop escuro: bloqueia clique enquanto a requisição roda.
export function LoadingOverlay({ visible }: LoadingOverlayProps) {
  if (!visible) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="pointer-events-auto fixed inset-0 z-[100] flex cursor-wait items-center justify-center bg-black/60 backdrop-blur-[2px]"
    >
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card px-8 py-6 shadow-2xl">
        <Loader2 className="size-10 animate-spin text-primary" aria-hidden />
        <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">Processando...</p>
      </div>
      <span className="sr-only">Processando solicitação, aguarde</span>
    </div>
  );
}
