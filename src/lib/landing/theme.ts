import type { CSSProperties } from 'react';

// Paleta de una landing (traída de Dopa Booking). Funciones puras.
export type ThemeColorKey = 'ink' | 'parchment' | 'parchment_dim' | 'clay' | 'moss' | 'gold' | 'wine';
export type LandingPageTheme = Partial<Record<ThemeColorKey, string>>;

// Colores por defecto de las landings.
export const DEFAULT_THEME_COLORS: Required<LandingPageTheme> = {
  ink: '#221c17',
  parchment: '#f3ece0',
  parchment_dim: '#e9e0d0',
  clay: '#9c4a2c',
  moss: '#5b6b4d',
  gold: '#b8873b',
  wine: '#4a2226',
};

// Maps LandingPageTheme keys to the CSS custom properties they override
// (defined with their brand defaults in src/app/globals.css). Unset keys
// simply inherit the :root default, so a partial override is safe.
const CSS_VAR_BY_KEY: Record<keyof LandingPageTheme, string> = {
  ink: '--ink',
  parchment: '--parchment',
  parchment_dim: '--parchment-dim',
  clay: '--clay',
  moss: '--moss',
  gold: '--gold',
  wine: '--wine',
};

export type ThemePreset = {
  name: string;
  colors: Required<LandingPageTheme>;
};

// Ready-made palettes shown as swatch cards in the admin so picking a look
// doesn't require tuning 7 colors by hand. "Classic Parchment" mirrors the
// brand defaults; the others swap the full set together for a cohesive feel.
export const THEME_PRESETS: ThemePreset[] = [
  { name: 'Classic Parchment', colors: { ...DEFAULT_THEME_COLORS } },
  {
    name: 'Midnight Wine',
    colors: {
      ink: '#f3ece0',
      parchment: '#2a1418',
      parchment_dim: '#241014',
      clay: '#d98b5f',
      moss: '#8a9a7a',
      gold: '#e3b05f',
      wine: '#7a3b42',
    },
  },
  {
    name: 'Spring Moss',
    colors: {
      ink: '#24291f',
      parchment: '#f1f4ec',
      parchment_dim: '#e4ead9',
      clay: '#6b7f4f',
      moss: '#46593a',
      gold: '#c99a3e',
      wine: '#5c3a3a',
    },
  },
  {
    name: 'Golden Hour',
    colors: {
      ink: '#2b1d10',
      parchment: '#fbf0dd',
      parchment_dim: '#f3e2c2',
      clay: '#b5651d',
      moss: '#73783e',
      gold: '#d9a441',
      wine: '#7a3420',
    },
  },
  {
    name: 'Blush Clay',
    colors: {
      ink: '#3a2420',
      parchment: '#f7ece6',
      parchment_dim: '#efdcd2',
      clay: '#b5614a',
      moss: '#7c8468',
      gold: '#c99a5c',
      wine: '#6e333a',
    },
  },
  {
    name: 'Rosé',
    colors: {
      ink: '#2e1a22',
      parchment: '#f8eef0',
      parchment_dim: '#efdde2',
      clay: '#a8456a',
      moss: '#7b6f80',
      gold: '#c79a6b',
      wine: '#5a2340',
    },
  },
  {
    name: 'Soft Linen',
    colors: {
      ink: '#262a30',
      parchment: '#f4f5f3',
      parchment_dim: '#e5e9e7',
      clay: '#6f8499',
      moss: '#7f978d',
      gold: '#c2ab83',
      wine: '#46546a',
    },
  },
  {
    name: 'Champagne',
    colors: {
      ink: '#2b2521',
      parchment: '#f7f2ea',
      parchment_dim: '#ece3d4',
      clay: '#94744c',
      moss: '#6f7564',
      gold: '#c8a96a',
      wine: '#3a3431',
    },
  },
  {
    name: 'Christmas Eve',
    colors: {
      ink: '#1d2620',
      parchment: '#f8f2e7',
      parchment_dim: '#eee3cf',
      clay: '#a3212b',
      moss: '#1f4d3a',
      gold: '#c9a24a',
      wine: '#5a161c',
    },
  },
  // Paletas de las plantillas de reserva rediseñadas (una por plantilla).
  { name: 'Ink Blue', colors: { ink: '#1c2430', parchment: '#ffffff', parchment_dim: '#f5f7fa', clay: '#1f3a5f', moss: '#3e4856', gold: '#9cc0ec', wine: '#0f1c2e' } },
  { name: 'Wine Rose', colors: { ink: '#2a1218', parchment: '#fbf4f5', parchment_dim: '#f3e6e9', clay: '#7a2436', moss: '#5b4048', gold: '#f0b8c4', wine: '#2a1218' } },
  { name: 'Moss Cream', colors: { ink: '#2b3324', parchment: '#f8f4ec', parchment_dim: '#ece6d8', clay: '#3d5a2a', moss: '#4c5543', gold: '#d8c27a', wine: '#1e2619' } },
  { name: 'Fuchsia', colors: { ink: '#3a1230', parchment: '#fdf3f7', parchment_dim: '#f6e1ea', clay: '#7a1f5a', moss: '#5e3a52', gold: '#f2b6d6', wine: '#2a0c22' } },
  { name: 'Lime Night', colors: { ink: '#15171a', parchment: '#f2f3f5', parchment_dim: '#e4e6ea', clay: '#2b3036', moss: '#4a4f57', gold: '#d4f06b', wine: '#0b0c0e' } },
  { name: 'Sage', colors: { ink: '#2f3d33', parchment: '#f6f8f4', parchment_dim: '#e8eee5', clay: '#3f5a46', moss: '#5b6a5f', gold: '#c9dcc4', wine: '#223026' } },
  { name: 'Champagne Gold', colors: { ink: '#3a2e1a', parchment: '#fbf8f2', parchment_dim: '#f3ecdf', clay: '#8a6a2e', moss: '#5c5140', gold: '#e2c58a', wine: '#2a2113' } },
  { name: 'Pine Red', colors: { ink: '#173527', parchment: '#f8f2e7', parchment_dim: '#efe5d2', clay: '#c8323a', moss: '#1f4d3a', gold: '#ff9b8e', wine: '#0f2219' } },
  { name: 'Warm Light', colors: { ink: '#1c1b19', parchment: '#f7f5f0', parchment_dim: '#ece8df', clay: '#8a5518', moss: '#4a4740', gold: '#f6c873', wine: '#3a2a14' } },
];

export function getThemePreset(name: string): ThemePreset | undefined {
  return THEME_PRESETS.find((preset) => preset.name === name);
}

export function themeToStyle(theme: LandingPageTheme | null | undefined): CSSProperties {
  if (!theme) return {};
  const style: Record<string, string> = {};
  for (const [key, cssVar] of Object.entries(CSS_VAR_BY_KEY)) {
    const value = theme[key as keyof LandingPageTheme];
    if (value) style[cssVar] = value;
  }
  return style as CSSProperties;
}
