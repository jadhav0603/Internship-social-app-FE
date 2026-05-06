// ─────────────────────────────────────────────
//  Theme Barrel Export
// ─────────────────────────────────────────────

export { Colors }    from './colors';
export { Gradients } from './gradients';
export { Spacing }   from './spacing';
export { Radius }    from './radius';
export { Shadows }   from './shadows';
export { Fonts }     from './fonts';
export { Glass }     from './glass';

import { Colors } from './colors';
import { Spacing } from './spacing';

export const colors = {
  background: Colors.bg.primary,
  card: Colors.glass.surface,
  cardBorder: Colors.glass.borderBright,
  inputFill: Colors.glass.surfaceLight,
  inputBorder: Colors.glass.border,
  buttonFill: Colors.accent.purple,
  buttonBorder: Colors.accent.purpleLight,
  buttonGlow: Colors.accent.purple,
  accent: Colors.accent.purpleLight,
  accentStrong: Colors.accent.teal,
  google: Colors.white,
  textPrimary: Colors.text.primary,
  textSecondary: Colors.text.secondary,
  textMuted: Colors.text.tertiary,
};

export const spacing = Spacing;
