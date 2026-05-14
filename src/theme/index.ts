// ─────────────────────────────────────────────
//  Theme Barrel Export
// ─────────────────────────────────────────────

export { Colors }    from './colors';
export {
  COVER_THEME_PRESETS,
  DEFAULT_PROFILE_COVER_THEME,
  resolveCoverThemePreset,
} from './coverThemes';
export { Gradients } from './gradients';
export { Spacing }   from './spacing';
export { Radius }    from './radius';
export { Shadows }   from './shadows';
export { Fonts }     from './fonts';
export { Glass }     from './glass';

import { Colors } from './colors';
import { Spacing } from './spacing';

export const colors = {
  get background() {
    return Colors.bg.primary;
  },
  get card() {
    return Colors.glass.surface;
  },
  get cardBorder() {
    return Colors.glass.borderBright;
  },
  get inputFill() {
    return Colors.glass.surfaceLight;
  },
  get inputBorder() {
    return Colors.glass.border;
  },
  get buttonFill() {
    return Colors.accent.purple;
  },
  get buttonBorder() {
    return Colors.accent.purpleLight;
  },
  get buttonGlow() {
    return Colors.accent.purple;
  },
  get accent() {
    return Colors.accent.purpleLight;
  },
  get accentStrong() {
    return Colors.accent.teal;
  },
  get google() {
    return Colors.white;
  },
  get textPrimary() {
    return Colors.text.primary;
  },
  get textSecondary() {
    return Colors.text.secondary;
  },
  get textMuted() {
    return Colors.text.tertiary;
  },
};

export const spacing = Spacing;
