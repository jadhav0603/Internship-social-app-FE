// ─────────────────────────────────────────────
//  Typography Scale
// ─────────────────────────────────────────────

export const Fonts = {
  // Sizes
  size: {
    xs:   10,
    sm:   12,
    base: 14,
    md:   15,
    lg:   16,
    xl:   18,
    xxl:  22,
    xxxl: 28,
    huge: 36,
  },

  // Weights
  weight: {
    regular:   '400' as const,
    medium:    '500' as const,
    semibold:  '600' as const,
    bold:      '700' as const,
    extrabold: '800' as const,
  },

  // Line heights
  lineHeight: {
    tight:   1.2,
    normal:  1.4,
    relaxed: 1.6,
    loose:   1.8,
  },

  // Letter spacing
  tracking: {
    tight:  -0.5,
    normal:  0,
    wide:    0.5,
    wider:   1.0,
    widest:  1.5,
  },
};
