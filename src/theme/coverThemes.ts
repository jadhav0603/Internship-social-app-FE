export type CoverThemePreset = {
  id: string;
  label: string;
  colors: readonly [string, string];
};

export const COVER_THEME_PRESETS: CoverThemePreset[] = [
  {
    id: 'indigoPulse',
    label: 'Indigo Pulse',
    colors: ['#4F46E5', '#7C3AED'] as const,
  },
  {
    id: 'violetDepth',
    label: 'Violet Depth',
    colors: ['#6D28D9', '#312E81'] as const,
  },
  {
    id: 'pinkOrbit',
    label: 'Pink Orbit',
    colors: ['#EC4899', '#8B5CF6'] as const,
  },
  {
    id: 'cyanCurrent',
    label: 'Cyan Current',
    colors: ['#06B6D4', '#2563EB'] as const,
  },
  {
    id: 'sunsetFlare',
    label: 'Sunset Flare',
    colors: ['#F97316', '#EF4444'] as const,
  },
  {
    id: 'emeraldFlow',
    label: 'Emerald Flow',
    colors: ['#10B981', '#14B8A6'] as const,
  },
  {
    id: 'graphiteGlow',
    label: 'Graphite Glow',
    colors: ['#111827', '#4B5563'] as const,
  },
  {
    id: 'neonMuse',
    label: 'Neon Muse',
    colors: ['#A3E635', '#22C55E'] as const,
  },
];

export type CoverThemeId = string;

export const DEFAULT_PROFILE_COVER_THEME =
  COVER_THEME_PRESETS[0] || {
    id: 'indigoPulse',
    label: 'Indigo Pulse',
    colors: ['#4F46E5', '#7C3AED'] as const,
  };

const normalizeThemeId = (value?: string | null) =>
  String(value ?? '')
    .trim()
    .toLowerCase();

export const resolveCoverThemePreset = (
  themeId?: string | null,
): CoverThemePreset | null => {
  const normalizedThemeId = normalizeThemeId(themeId);

  if (!normalizedThemeId) {
    return null;
  }

  return (
    COVER_THEME_PRESETS.find(theme => normalizeThemeId(theme.id) === normalizedThemeId) ||
    null
  );
};
