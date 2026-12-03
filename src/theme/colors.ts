/**
 * Centralized Theme Color Constants (JavaScript / TypeScript)
 * Changing colors here or in theme.css updates the theme project-wide.
 */

export const themeColors = {
  primary: '#0f4c5c',
  primaryHover: '#0b3c49',
  primaryLight: '#f0f8fa',
  primaryBorder: 'rgba(15, 76, 92, 0.35)',

  secondary: '#315d70',
  secondaryHover: '#244755',
  secondaryLight: '#f4efe2',

  bgPage: '#f8fafc',
  bgParchment: '#fffdf7',
  bgSurface: '#ffffff',

  textMain: '#0f4c5c',
  textBody: '#1e3842',
  textMuted: '#526e7a',

  success: '#059669',
  warning: '#d97706',
  error: '#dc2626',
} as const;

export type ThemeColors = typeof themeColors;
