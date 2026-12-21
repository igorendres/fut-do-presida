import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  applyTheme,
  nextTheme,
  persistTheme,
  readStoredTheme,
  startThemeTransition,
  type Theme,
} from '@/lib/theme';

type ThemeContextValue = {
  theme: Theme;
  isDark: boolean;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

/**
 * Guarda o tema escolhido (localStorage) e o reflete no <html>.
 * O script inline do index.html já aplica o tema antes do primeiro render;
 * este provider só mantém estado reativo e persiste trocas futuras.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(() => readStoredTheme());

  useEffect(() => {
    applyTheme(theme);
    persistTheme(theme);
  }, [theme]);

  const setTheme = useCallback((next: Theme) => {
    startThemeTransition();
    setThemeState(next);
  }, []);

  const toggleTheme = useCallback(() => {
    startThemeTransition();
    setThemeState((current) => nextTheme(current));
  }, []);

  const value = useMemo<ThemeContextValue>(
    () => ({ theme, isDark: theme === 'dark', setTheme, toggleTheme }),
    [theme, setTheme, toggleTheme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error('useTheme precisa estar dentro de <ThemeProvider>');
  }

  return context;
}
