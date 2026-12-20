import type { TokenName } from './types';
export { TOKEN_NAMES } from './types';

export type Palette = {
  readonly [K in TokenName]: string;
};

// Stitch handoff §2 — owner-approved 2026-12-14. Legacy names stay mapped to
// the approved values so screens that still use them keep rendering.
export const dark: Palette = {
  canvas: '#121215',
  card: '#1C1C21',
  container: '#24242B',
  interactive: '#24242B',
  surfaceLow: '#24242B',
  surfaceMid: '#2C2C35',
  surfaceHigh: '#363642',
  divider: '#2E2E38',
  border: '#454552',
  primary: '#E8B931',
  primaryText: '#E8B931',
  onPrimary: '#111111',
  onAccent: '#111111',
  positive: '#4BAE6F',
  caution: '#E8CE82',
  cautionText: '#E8CE82',
  negative: '#BA1A1A',
  accentGreen: '#4BAE6F',
  accentCyan: '#5CA4C9',
  accentPink: '#E06C88',
  accentPurple: '#8D86C9',
  accentAmber: '#E8CE82',
  error: '#BA1A1A',
  errorContainer: '#4A1717',
  onError: '#FFFFFF',
  onErrorContainer: '#F2C4C0',
  shadow: '#000000',
  text: '#F5F3EE',
  textSecondary: '#A8A49B',
  textMuted: '#A8A49B',
  positiveTint: 'rgba(75,174,111,0.16)',
  cautionTint: 'rgba(232,206,130,0.14)',
  negativeTint: 'rgba(186,26,26,0.20)',
  scrim: 'rgba(0,0,0,0.65)',
  fontDisplay: 'PlusJakartaSans_800ExtraBold',
  fontHeading: 'PlusJakartaSans_700Bold',
  fontBody: 'PlusJakartaSans_400Regular',
  fontNumeric: 'JetBrainsMono_600SemiBold',
  fontBodyMedium: 'PlusJakartaSans_500Medium',
  fontHeadingMedium: 'PlusJakartaSans_600SemiBold',
  fontNumericBold: 'JetBrainsMono_700Bold',
  fontNumericMedium: 'JetBrainsMono_500Medium',
};

export const light: Palette = {
  canvas: '#ECE8DE',
  card: '#F7F5EF',
  container: '#E5E0D5',
  interactive: '#E5E0D5',
  surfaceLow: '#E5E0D5',
  surfaceMid: '#DCD6C9',
  surfaceHigh: '#D1CBBF',
  divider: '#C7C0B2',
  border: '#111111',
  primary: '#E8B931',
  primaryText: '#7A5A00',
  onPrimary: '#111111',
  onAccent: '#111111',
  positive: '#4BAE6F',
  caution: '#E8CE82',
  cautionText: '#6B5300',
  negative: '#BA1A1A',
  accentGreen: '#4BAE6F',
  accentCyan: '#5CA4C9',
  accentPink: '#E06C88',
  accentPurple: '#8D86C9',
  accentAmber: '#E8CE82',
  error: '#BA1A1A',
  errorContainer: '#F2C4C0',
  onError: '#FFFFFF',
  onErrorContainer: '#93000A',
  shadow: '#111111',
  text: '#111111',
  textSecondary: '#555044',
  textMuted: '#555044',
  positiveTint: '#E7F2EA',
  cautionTint: '#F7F0DC',
  negativeTint: '#F2C4C0',
  scrim: 'rgba(17,17,17,0.45)',
  fontDisplay: 'PlusJakartaSans_800ExtraBold',
  fontHeading: 'PlusJakartaSans_700Bold',
  fontBody: 'PlusJakartaSans_400Regular',
  fontNumeric: 'JetBrainsMono_600SemiBold',
  fontBodyMedium: 'PlusJakartaSans_500Medium',
  fontHeadingMedium: 'PlusJakartaSans_600SemiBold',
  fontNumericBold: 'JetBrainsMono_700Bold',
  fontNumericMedium: 'JetBrainsMono_500Medium',
};

export const tokens = { dark, light };

export type Theme = typeof tokens;

// §2.6 spacing, radii, elevation, motion, icon sizes. Screens consume these
// instead of carrying raw numbers.
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  section: 24,
  page: 16,
} as const;

export const radii = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  full: 9999,
} as const;

export const borderWidth = {
  hairline: 1,
  thick: 2,
} as const;

export const iconSize = {
  sm: 16,
  md: 20,
  lg: 24,
  xl: 32,
  xxl: 40,
} as const;

export const layout = {
  minTarget: 44,
  topBar: 56,
  tabBar: 64,
  avatar: 40,
  avatarLarge: 56,
  brandMark: 96,
  thumbnail: 56,
  progressWidth: 320,
  progressHeight: 16,
  dialogMaxWidth: 420,
  contentMaxWidth: 500,
} as const;

export const motion = {
  stateChange: 80,
  surfaceEnter: 180,
  surfaceExit: 120,
} as const;

export const shadowOffset = {
  card: 3,
  small: 2,
  pressed: 1,
} as const;

export const typeScale = {
  displayXl: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 48,
    lineHeight: 52,
    letterSpacing: -1,
    fontWeight: '800',
  },
  displayLg: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 36,
    lineHeight: 40,
    letterSpacing: -0.75,
    fontWeight: '800',
  },
  displayLgMobile: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 28,
    lineHeight: 32,
    letterSpacing: -0.5,
    fontWeight: '800',
  },
  headlineLg: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 24,
    lineHeight: 28,
    letterSpacing: -0.25,
    fontWeight: '700',
  },
  headlineMd: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 20,
    lineHeight: 24,
    letterSpacing: -0.2,
    fontWeight: '700',
  },
  titleMd: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 16,
    lineHeight: 20,
    letterSpacing: 0,
    fontWeight: '700',
  },
  bodyMd: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 0,
    fontWeight: '500',
  },
  bodySm: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0,
    fontWeight: '500',
  },
  labelLg: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 14,
    lineHeight: 18,
    letterSpacing: 0.1,
    fontWeight: '700',
  },
  labelSm: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12,
    lineHeight: 14,
    letterSpacing: 0.3,
    fontWeight: '700',
  },
  monoLg: {
    fontFamily: 'JetBrainsMono_700Bold',
    fontSize: 24,
    lineHeight: 28,
    letterSpacing: -0.5,
    fontWeight: '700',
  },
  monoMd: {
    fontFamily: 'JetBrainsMono_600SemiBold',
    fontSize: 14,
    lineHeight: 18,
    letterSpacing: 0,
    fontWeight: '600',
  },
  monoSm: {
    fontFamily: 'JetBrainsMono_600SemiBold',
    fontSize: 12,
    lineHeight: 14,
    letterSpacing: 0,
    fontWeight: '600',
  },
} as const;
