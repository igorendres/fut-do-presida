import { Moon, Sun } from 'lucide-react';
import { useTheme } from '@/components/theme/ThemeProvider';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type ThemeToggleProps = {
  className?: string;
};

/** Alterna claro/escuro com feedback de ícone (fade+zoom) na troca. */
export function ThemeToggle({ className }: ThemeToggleProps) {
  const { isDark, toggleTheme } = useTheme();
  const label = isDark ? 'Alternar para tema claro' : 'Alternar para tema escuro';
  const Icon = isDark ? Moon : Sun;

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      className={cn('size-11 shrink-0 rounded-xl', className)}
    >
      <Icon
        key={isDark ? 'dark' : 'light'}
        data-icon="inline-start"
        aria-hidden
        className="animate-in fade-in zoom-in-50 duration-300"
      />
    </Button>
  );
}
