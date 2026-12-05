import { Platform } from 'react-native';

/**
 * Design tokens condivisi da tutta l'app.
 * Tema chiaro "palestra anti-truffa": sfondo bianco/azzurro, card bianche,
 * accento blu per titoli, azioni e indicatori.
 */
export const colors = {
  background: '#F2F6FF',
  backgroundElevated: '#FAFCFF',
  surface: '#FFFFFF',
  surfaceMuted: '#EDF3FF',
  surfaceStrong: '#DCE8FF',
  text: '#0E2244',
  textMuted: '#4C6085',
  textDim: '#6B7C9E',
  border: '#D9E4F7',
  borderStrong: '#BCCDEB',
  primary: '#1D5BF0',
  primaryDark: '#1544C2',
  primarySoft: 'rgba(29, 91, 240, 0.10)',
  accent: '#1D5BF0',
  accentSoft: 'rgba(29, 91, 240, 0.08)',
  danger: '#D92D20',
  dangerSoft: 'rgba(217, 45, 32, 0.09)',
  success: '#12874A',
  successSoft: 'rgba(18, 135, 74, 0.10)',
  warning: '#B45309',
  white: '#FFFFFF',
  onPrimary: '#FFFFFF',
  overlay: 'rgba(14, 34, 68, 0.55)',
  black: '#0E2244',
};

/** Gradiente blu usato dalle card in evidenza (testo sempre bianco). */
export const heroGradient = ['#0F3AA8', '#1D5BF0', '#3B82F6'];

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
};

export const radius = {
  sm: 10,
  md: 14,
  lg: 20,
  xl: 28,
  pill: 999,
};

export const layout = {
  maxWidth: 960,
};

/**
 * Ombre native su iOS/Android e box-shadow sul web.
 */
export const cardShadow = Platform.select({
  web: { boxShadow: '0 12px 28px rgba(20, 55, 120, 0.09)' },
  default: {
    shadowColor: '#1E3A8A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 18,
    elevation: 3,
  },
});

/**
 * Colori delle categorie di attacco usati nei report e nei badge.
 */
export const categoryColors = {
  phishing_bancario: { text: '#1D4ED8', background: 'rgba(29, 78, 216, 0.10)' },
  finto_corriere: { text: '#0369A1', background: 'rgba(3, 105, 161, 0.10)' },
  finto_supporto: { text: '#6D28D9', background: 'rgba(109, 40, 217, 0.10)' },
  truffa_figlio: { text: '#BE185D', background: 'rgba(190, 24, 93, 0.10)' },
  finta_vincita: { text: '#B45309', background: 'rgba(180, 83, 9, 0.10)' },
  falso_rimborso: { text: '#047857', background: 'rgba(4, 120, 87, 0.10)' },
  phishing_account: { text: '#A21CAF', background: 'rgba(162, 28, 175, 0.10)' },
  truffa_marketplace: { text: '#C2410C', background: 'rgba(194, 65, 12, 0.10)' },
  legittimo: { text: '#12874A', background: 'rgba(18, 135, 74, 0.10)' },
};

export function getCategoryColors(category) {
  return categoryColors[category] ?? { text: colors.primary, background: colors.primarySoft };
}
