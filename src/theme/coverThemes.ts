export const COVER_THEME_PRESETS = [
  {id: 'indigoPulse', colors: ['#5865F2', '#404EED'] as const},
  {id: 'violetDepth', colors: ['#7C3AED', '#312E81'] as const},
  {id: 'pinkOrbit', colors: ['#EC4899', '#8B5CF6'] as const},
  {id: 'cyanCurrent', colors: ['#06B6D4', '#2563EB'] as const},
  {id: 'sunsetFlare', colors: ['#F59E0B', '#EF4444'] as const},
  {id: 'emeraldFlow', colors: ['#10B981', '#059669'] as const},
  {id: 'graphiteGlow', colors: ['#111827', '#374151'] as const},
  {id: 'neonMuse', colors: ['#4F46E5', '#EC4899'] as const},
] as const;

export type CoverThemePreset = (typeof COVER_THEME_PRESETS)[number];
export type CoverThemeId = CoverThemePreset['id'];

export const DEFAULT_PROFILE_COVER_THEME = COVER_THEME_PRESETS[0];

export const resolveCoverThemePreset = (
  themeId?: string | null,
): CoverThemePreset | null =>
  COVER_THEME_PRESETS.find(theme => theme.id === themeId) || null;
