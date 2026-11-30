import { Platform } from 'react-native';

export const Palette = {
  paper: '#F2F5F8',
  paperWarm: '#E8EDF2',
  surface: '#FFFFFF',
  surfaceMuted: '#F8FAFC',
  forest: '#0F172A',
  forestBrand: '#0F4C3A',
  forestTeal: '#0F766E',
  forestDeep: '#093428',
  terra: '#FB641B',
  terraAccent: '#FF9F00',
  terraDeep: '#C2410C',
  amber: '#FF9F00',
  amberSoft: '#FEF3C7',
  amberBorder: '#FDE68A',
  amberText: '#92400E',
  goldText: '#FCD34D',
  rose: '#E11D48',
  roseSoft: '#FFE4E6',
  indigo: '#4338CA',
  indigoSoft: '#EEF2FF',
  sand: '#E2E8F0',
  sandBorder: '#CBD5E1',
  sage: '#0F766E',
  muted: '#64748B',
  butter: '#FDE68A',
  success: '#15803D',
  successBright: '#16A34A',
  successSoft: '#DCFCE7',
  warning: '#B45309',
  warningSoft: '#FEF3C7',
  danger: '#DC2626',
  dangerSoft: '#FEE2E2',
  white: '#FFFFFF',
  black: '#000000',
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 22,
  xxl: 30,
} as const;

export const Radius = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  pill: 999,
} as const;

export const FontFamily = {
  serif: 'CormorantGaramond_500Medium',
  serifSemi: 'CormorantGaramond_600SemiBold',
  serifBold: 'CormorantGaramond_700Bold',
  serifItalic: 'CormorantGaramond_500Medium_Italic',
  sans: 'Manrope_400Regular',
  sansMedium: 'Manrope_500Medium',
  sansSemi: 'Manrope_600SemiBold',
  sansBold: 'Manrope_700Bold',
} as const;

export const Shadow = {
  card: {
    boxShadow: '0 2px 10px rgba(15, 23, 42, 0.06)',
  },
  elevated: {
    boxShadow: '0 6px 20px rgba(15, 76, 58, 0.14)',
  },
} as const;

export const ANDROID_RIPPLE = {
  color: 'rgba(15, 118, 110, 0.12)',
} as const;

export const TAB_BAR_INSET = Platform.select({
  ios: 86,
  android: 76,
  default: 72,
}) as number;
