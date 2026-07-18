export const theme = {
  colors: {
    background: '#F8FAFC',      // Off White background
    backgroundAlt: '#F1F5F9',   // Slate 100 for contrast
    card: '#FFFFFF',            // White surface
    cardElevated: '#FFFFFF',    // White surface elevated
    text: '#0F172A',            // Slate 900 primary text
    textMuted: '#64748B',       // Slate 500 secondary text
    textFaint: '#94A3B8',       // Slate 400 faint text
    primary: '#4F46E5',         // Indigo primary
    primaryLight: '#818CF8',    // Indigo light
    primaryMuted: 'rgba(79, 70, 229, 0.08)',
    primaryBorder: 'rgba(79, 70, 229, 0.2)',
    accent: '#8B5CF6',          // Accent purple
    accentLight: '#A78BFA',
    secondary: '#38BDF8',       // Sky Blue secondary
    warning: '#F59E0B',         // Amber warning
    warningMuted: 'rgba(245, 158, 11, 0.08)',
    error: '#EF4444',           // Rose error/danger
    errorMuted: 'rgba(239, 68, 68, 0.08)',
    border: '#F1F5F9',          // Slate 100 border (extremely soft)
    borderLight: '#F8FAFC',     // Slate 50 border (nearly invisible)
    separator: '#F1F5F9',       // Slate 100 separator
    overlay: 'rgba(15, 23, 42, 0.4)', // Muted dark overlay
    // Status colors
    green: '#10B981',           // Emerald success
    partial: '#F59E0B',         // Amber warning
    grey: '#E2E8F0',            // Slate 200 incomplete
    skipped: '#64748B',         // Slate 500 skipped
  },
  spacing: {
    xs: 4,
    s: 8,
    m: 16,
    l: 24,
    xl: 32,
    xxl: 48,
    xxxl: 64,
  },
  typography: {
    hero: { fontSize: 42, fontWeight: '800' as const, letterSpacing: -1 },
    h1: { fontSize: 36, fontWeight: '800' as const, letterSpacing: -0.5 },
    h2: { fontSize: 24, fontWeight: '700' as const, letterSpacing: -0.3 },
    h3: { fontSize: 20, fontWeight: '700' as const, letterSpacing: -0.2 },
    body: { fontSize: 16, fontWeight: '400' as const, lineHeight: 24 },
    bodyMedium: { fontSize: 16, fontWeight: '500' as const },
    label: { fontSize: 14, fontWeight: '600' as const, letterSpacing: 0.2 },
    caption: { fontSize: 12, fontWeight: '400' as const },
    captionBold: { fontSize: 12, fontWeight: '700' as const, letterSpacing: 0.5 },
    micro: { fontSize: 10, fontWeight: '700' as const, letterSpacing: 1 },
  },
  radii: {
    xs: 4,
    s: 8,
    m: 12,
    l: 16,
    xl: 24,
    xxl: 32,
    full: 9999,
  },
  shadows: {
    small: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.15,
      shadowRadius: 4,
      elevation: 3,
    },
    medium: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.2,
      shadowRadius: 8,
      elevation: 6,
    },
    large: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.3,
      shadowRadius: 16,
      elevation: 12,
    },
    glow: {
      shadowColor: '#10B981',
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0.25,
      shadowRadius: 12,
      elevation: 8,
    },
  },
  animation: {
    fast: 150,
    normal: 250,
    slow: 400,
  },
};
