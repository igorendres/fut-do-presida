import { CircleAlert, CircleCheck, X } from 'lucide-react';
import { useEffect } from 'react';
import { cn } from '@/lib/utils';

export type FeedbackVariant = 'success' | 'error';

export type FeedbackToast = {
  id: number;
  variant: FeedbackVariant;
  text: string;
};

const AUTO_DISMISS_MS = 4000;

type TopFeedbackBannerProps = {
  feedback: FeedbackToast | null;
  onDismiss: () => void;
};

// Confirmação/erro de ação no topo da tela: aparece rápido, some sozinho e pode ser fechado na mão.
export function TopFeedbackBanner({ feedback, onDismiss }: TopFeedbackBannerProps) {
  useEffect(() => {
    if (!feedback) {
      return;
    }
    const timer = window.setTimeout(onDismiss, AUTO_DISMISS_MS);
    return () => window.clearTimeout(timer);
  }, [feedback, onDismiss]);

  if (!feedback) {
    return null;
  }

  const success = feedback.variant === 'success';

  return (
    <div
      role={success ? 'status' : 'alert'}
      aria-live={success ? 'polite' : 'assertive'}
      className={cn(
        'pointer-events-auto fixed left-1/2 top-[calc(env(safe-area-inset-top)+4.5rem)] z-[60] flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 animate-in items-start gap-2.5 rounded-xl border px-3.5 py-3 shadow-2xl backdrop-blur-xl duration-200 fade-in slide-in-from-top-2',
        success
          ? 'border-success/40 bg-success/15 text-success'
          : 'border-destructive/50 bg-destructive/15 text-destructive',
      )}
    >
      {success ? (
        <CircleCheck className="mt-0.5 size-4 shrink-0" />
      ) : (
        <CircleAlert className="mt-0.5 size-4 shrink-0" />
      )}
      <p className="min-w-0 flex-1 text-sm font-medium leading-snug">{feedback.text}</p>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Fechar aviso"
        className="-m-1.5 shrink-0 rounded-md p-1.5 transition-colors hover:bg-foreground/10"
      >
        <X className="size-4" />
      </button>
    </div>
  );
}
