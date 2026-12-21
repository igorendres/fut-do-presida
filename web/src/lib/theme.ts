export type Theme = 'dark' | 'light';

export const THEME_STORAGE_KEY = 'fut-theme';
export const DEFAULT_THEME: Theme = 'dark';

const DARK_THEME_COLOR = '#0B0E11';
const LIGHT_THEME_COLOR = '#F6F7F9';

const THEME_TRANSITION_MS = 320;

let transitionTimer: number | undefined;

function isTheme(value: string | null): value is Theme {
  return value === 'dark' || value === 'light';
}

/** Preferência salva pelo usuário; sem valor válido, escuro (padrão do produto). */
export function readStoredTheme(): Theme {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isTheme(stored) ? stored : DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME;
  }
}

/** Aplica o tema no <html> e no meta theme-color (status bar do mobile). */
export function applyTheme(theme: Theme): void {
  const root = document.documentElement;
  root.classList.toggle('dark', theme === 'dark');
  root.style.colorScheme = theme;

  const meta = document.querySelector('meta[name="theme-color"]');
  meta?.setAttribute('content', theme === 'dark' ? DARK_THEME_COLOR : LIGHT_THEME_COLOR);
}

export function persistTheme(theme: Theme): void {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // localStorage indisponível (modo privado): tema vale só para a sessão.
  }
}

export function nextTheme(theme: Theme): Theme {
  return theme === 'dark' ? 'light' : 'dark';
}

/**
 * Habilita transição de cores só na troca manual, para não animar
 * o primeiro render nem o scroll. Remove a classe sozinho.
 */
export function startThemeTransition(): void {
  const root = document.documentElement;
  root.classList.add('theme-switching');

  if (transitionTimer !== undefined) {
    window.clearTimeout(transitionTimer);
  }
  transitionTimer = window.setTimeout(() => {
    root.classList.remove('theme-switching');
    transitionTimer = undefined;
  }, THEME_TRANSITION_MS);
}
