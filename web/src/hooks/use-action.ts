import { useFeedback } from '@/components/feedback/FeedbackProvider';

// Wrapper de mutações: spinner global durante o processar + banner de confirmação/erro no topo.
export function useAction() {
  const { runAction, pending, showFeedback } = useFeedback();
  return { run: runAction, pending, showFeedback };
}
