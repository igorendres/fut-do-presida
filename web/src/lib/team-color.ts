import type { Theme } from '@/lib/theme';

/**
 * Cores customizadas dos times são arbitrárias (padrão: Branco #FFFFFF).
 * Em fundo claro uma cor muito clara some; em fundo escuro uma cor muito
 * escura some. Estas funções devolvem variações legíveis por tema.
 */

const HEX_PATTERN = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

const SURFACE: Record<Theme, string> = {
  dark: '#0B0E11',
  light: '#F6F7F9',
};

const INK: Record<Theme, string> = {
  dark: '#F2F4F7',
  light: '#0B0E11',
};

/** Limite de luminância para texto em fundo claro (contraste ≈ 3:1). */
const LIGHT_MAX_LUMINANCE = 0.2667;
/** Luminância mínima para texto em fundo escuro (contraste ≈ 3:1). */
const DARK_MIN_LUMINANCE = 0.118;
/** Abaixo disso a cor é praticamente acinzentada: tinta neutra resolve melhor. */
const MIN_CHROMA = 0.06;

type Rgb = readonly [number, number, number];

export function normalizeHex(value: string): string | null {
  if (!HEX_PATTERN.test(value)) {
    return null;
  }

  if (value.length === 4) {
    const [, red, green, blue] = value;
    return `#${red}${red}${green}${green}${blue}${blue}`.toUpperCase();
  }

  return value.toUpperCase();
}

function toRgb(hex: string): Rgb {
  const normalized = normalizeHex(hex);
  if (!normalized) {
    return [0, 0, 0];
  }

  return [
    Number.parseInt(normalized.slice(1, 3), 16),
    Number.parseInt(normalized.slice(3, 5), 16),
    Number.parseInt(normalized.slice(5, 7), 16),
  ];
}

function toHex([red, green, blue]: Rgb): string {
  const channel = (value: number) =>
    Math.max(0, Math.min(255, Math.round(value)))
      .toString(16)
      .padStart(2, '0');

  return `#${channel(red)}${channel(green)}${channel(blue)}`.toUpperCase();
}

function srgbToLinear(value: number): number {
  const normalized = value / 255;
  return normalized <= 0.04045 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
}

function luminance(rgb: Rgb): number {
  return 0.2126 * srgbToLinear(rgb[0]) + 0.7152 * srgbToLinear(rgb[1]) + 0.0722 * srgbToLinear(rgb[2]);
}

function contrast(a: string, b: string): number {
  const lumA = luminance(toRgb(a));
  const lumB = luminance(toRgb(b));
  const [lighter, darker] = lumA > lumB ? [lumA, lumB] : [lumB, lumA];
  return (lighter + 0.05) / (darker + 0.05);
}

function chroma(rgb: Rgb): number {
  return (Math.max(...rgb) - Math.min(...rgb)) / 255;
}

/** Escala os canais preservando matiz até a luminância alvo. */
function scaleToLuminance(rgb: Rgb, target: number): Rgb {
  const current = luminance(rgb);
  if (current <= 0) {
    return rgb;
  }

  const factor = (target / current) ** (1 / 2.4);
  return [rgb[0] * factor, rgb[1] * factor, rgb[2] * factor];
}

/**
 * Cor do time legível sobre o fundo do tema:
 * mantém a cor original quando o contraste basta, escurece/clareia a matiz
 * quando não basta, e cai para tinta neutra em cores acinzentadas (ex.: Branco).
 */
export function readableTeamColor(color: string, theme: Theme): string {
  const normalized = normalizeHex(color);
  if (!normalized) {
    return INK[theme];
  }

  const rgb = toRgb(normalized);
  const current = luminance(rgb);
  const outOfRange = theme === 'light' ? current > LIGHT_MAX_LUMINANCE : current < DARK_MIN_LUMINANCE;

  if (!outOfRange) {
    return normalized;
  }

  if (chroma(rgb) < MIN_CHROMA) {
    return INK[theme];
  }

  const target = theme === 'light' ? LIGHT_MAX_LUMINANCE : DARK_MIN_LUMINANCE;
  return toHex(scaleToLuminance(rgb, target));
}

/**
 * Borda de escudos/badges com a cor do time: quando a cor some no fundo
 * (ex.: Branco no claro), usa a borda sutil do tema.
 */
export function teamBorderColor(color: string, theme: Theme): string {
  const normalized = normalizeHex(color);
  if (!normalized || contrast(normalized, SURFACE[theme]) < 1.35) {
    return 'hsl(var(--border))';
  }

  return `${normalized}66`;
}

/** Fundo tintido com a cor do time; invisível no claro vira muted do tema. */
export function teamBackgroundColor(color: string, theme: Theme): string {
  const normalized = normalizeHex(color);
  if (!normalized || contrast(normalized, SURFACE[theme]) < 1.35) {
    return 'hsl(var(--muted))';
  }

  return `${normalized}1a`;
}
