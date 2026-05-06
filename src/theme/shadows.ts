// ─────────────────────────────────────────────
//  Shadow Definitions
// ─────────────────────────────────────────────

export const Shadows = {
  // Card shadow — subtle dark depth
  card: {
    shadowColor:   '#000000',
    shadowOffset:  { width: 0, height: 8 },
    shadowOpacity: 0.40,
    shadowRadius:  20,
    elevation:     12,
  },

  // Glow — accent purple
  glow: {
    shadowColor:   '#7B61FF',
    shadowOffset:  { width: 0, height: 0 },
    shadowOpacity: 0.45,
    shadowRadius:  16,
    elevation:     8,
  },

  // Like glow — pink/red
  likeGlow: {
    shadowColor:   '#FF4D6A',
    shadowOffset:  { width: 0, height: 0 },
    shadowOpacity: 0.55,
    shadowRadius:  12,
    elevation:     6,
  },

  // Navigation bar
  nav: {
    shadowColor:   '#000000',
    shadowOffset:  { width: 0, height: -4 },
    shadowOpacity: 0.50,
    shadowRadius:  24,
    elevation:     20,
  },

  // Header
  header: {
    shadowColor:   '#000000',
    shadowOffset:  { width: 0, height: 4 },
    shadowOpacity: 0.30,
    shadowRadius:  12,
    elevation:     10,
  },

  // Subtle — light UI elements
  subtle: {
    shadowColor:   '#000000',
    shadowOffset:  { width: 0, height: 2 },
    shadowOpacity: 0.20,
    shadowRadius:  6,
    elevation:     4,
  },
};
