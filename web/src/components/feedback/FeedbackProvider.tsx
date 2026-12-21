import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { LoadingOverlay } from '@/components/feedback/LoadingOverlay';
import {
  TopFeedbackBanner,
  type FeedbackToast,
  type FeedbackVariant,
} from '@/components/feedback/TopFeedbackBanner';

type RunActionOptions = {
  /** Mensagem exibida no topo quando a ação termina com sucesso. */
  successMessage?: string;
  /** Mensagem de erro padrão quando a falha não trouxer mensagem legível. */
  errorMessage?: string;
  /** Deixa o erro para o caller tratar (ex.: fluxo condicional de onboarding). */
  silentError?: boolean;
};

type ActionResult<T> = { ok: true; data: T } | { ok: false; error: unknown };

type FeedbackContextValue = {
  /** True enquanto há ao menos uma ação de usuário em voo (bloqueia clique). */
  pending: boolean;
  showFeedback: (variant: FeedbackVariant, text: string) => void;
  runAction: <T>(action: () => Promise<T>, options?: RunActionOptions) => Promise<ActionResult<T>>;
};

const FeedbackContext = createContext<FeedbackContextValue | null>(null);

function toMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [pendingCount, setPendingCount] = useState(0);
  const [feedback, setFeedback] = useState<FeedbackToast | null>(null);
  const nextIdRef = useRef(0);

  const showFeedback = useCallback((variant: FeedbackVariant, text: string) => {
    nextIdRef.current += 1;
    setFeedback({ id: nextIdRef.current, variant, text });
  }, []);

  const dismissFeedback = useCallback(() => setFeedback(null), []);

  // Único caminho das ações de usuário: overlay no processar, banner no fim, sempre fecha no finally.
  const runAction = useCallback(
    async function run<T>(action: () => Promise<T>, options: RunActionOptions = {}): Promise<ActionResult<T>> {
      setPendingCount((count) => count + 1);
      try {
        const data = await action();
        if (options.successMessage) {
          showFeedback('success', options.successMessage);
        }
        return { ok: true, data };
      } catch (error) {
        if (!options.silentError) {
          showFeedback('error', toMessage(error, options.errorMessage ?? 'Falha na operação'));
        }
        return { ok: false, error };
      } finally {
        setPendingCount((count) => Math.max(0, count - 1));
      }
    },
    [showFeedback],
  );

  const value = useMemo<FeedbackContextValue>(
    () => ({ pending: pendingCount > 0, showFeedback, runAction }),
    [pendingCount, showFeedback, runAction],
  );

  return (
    <FeedbackContext.Provider value={value}>
      {children}
      <LoadingOverlay visible={pendingCount > 0} />
      <TopFeedbackBanner feedback={feedback} onDismiss={dismissFeedback} />
    </FeedbackContext.Provider>
  );
}

export function useFeedback(): FeedbackContextValue {
  const context = useContext(FeedbackContext);
  if (!context) {
    throw new Error('useFeedback deve ser usado dentro de FeedbackProvider');
  }
  return context;
}
