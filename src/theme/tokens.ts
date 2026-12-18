/*
 * Design tokens ported from the web app's src/styles/global.css.
 *
 * Senior-friendly rules: body text 21px+, high contrast, tap targets
 * 54px+, single column. Font sizes come from the reader's text-size
 * choice (Profile → Text size), exactly like the web's data-text-size.
 */

export const colors = {
  primary: '#1F4E79',
  primaryDark: '#163a5a',
  // Teal deepened so white text on it passes WCAG AA at every size
  accent: '#1f7a70',
  accentPressed: '#19665d',
  gold: '#F4B942',
  bg: '#EAF5FB',
  card: '#ffffff',
  text: '#1a1a1a',
  textMuted: '#4a5568',
  border: '#b8d4e8',
  // Outline for things you can tap or type in (3:1 on white)
  controlBorder: '#6a8fb0',
  success: '#1a6a61',
  successBg: '#d0f0ed',
  error: '#922b21',
  errorBg: '#fde8e8',
  warning: '#7a5300',
  warningBg: '#fef6e4',
  warningBorder: '#d4ac0d',
  infoBg: '#eaf3fb',
  white: '#ffffff',
} as const;

export const space = { xs: 8, sm: 12, md: 20, lg: 32, xl: 48 } as const;

export const radius = 12;

/*
 * Phones can enlarge text system-wide (iOS Larger Text, Android Font size).
 * We honour that on top of the reader's in-app choice, but cap the extra
 * system scaling so cards and buttons never overflow: 21pt body text can
 * still grow to ~32pt.
 */
export const MAX_FONT_SCALE = 1.5;

// Minimum height of anything tappable or typeable.
export const TAP_MIN = 54;

export type TextSizeId = 'standard' | 'large' | 'largest';

export const TEXT_SIZES: { id: TextSizeId; label: string }[] = [
  { id: 'standard', label: 'Standard' },
  { id: 'large', label: 'Large' },
  { id: 'largest', label: 'Largest' },
];

export type FontScale = { sm: number; base: number; lg: number; xl: number; xxl: number; xxxl: number };

export const fontScales: Record<TextSizeId, FontScale> = {
  standard: { sm: 19, base: 21, lg: 23, xl: 27, xxl: 33, xxxl: 40 },
  large: { sm: 22, base: 24, lg: 26, xl: 30, xxl: 36, xxxl: 44 },
  largest: { sm: 25, base: 27, lg: 29, xl: 33, xxl: 39, xxxl: 48 },
};

// Body copy line height on the web is 1.6; React Native needs absolute values.
export const lineHeightFor = (fontSize: number, ratio = 1.6) => Math.round(fontSize * ratio);
