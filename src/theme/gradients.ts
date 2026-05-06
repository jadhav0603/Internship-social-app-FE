// ─────────────────────────────────────────────
//  Gradient Definitions
// ─────────────────────────────────────────────

export const Gradients = {
  // Full-screen dark background
  background: ['#0D0D0F', '#13131A', '#1A1A2E'] as const,

  // Active story ring border (gradient around avatar)
  storyRingActive:   ['#7B61FF', '#FF6B9D', '#FFB347'] as const,
  storyRingInactive: ['rgba(255,255,255,0.15)', 'rgba(255,255,255,0.05)'] as const,

  // Add-story button background
  addStory: ['#7B61FF', '#FF6B9D'] as const,

  // Post card bottom fade overlay
  cardOverlay: ['transparent', 'rgba(0,0,0,0.40)'] as const,

  // Glass card surface
  glassSurface: ['rgba(255,255,255,0.08)', 'rgba(255,255,255,0.02)'] as const,

  // Floating nav bar
  navBar:    ['rgba(22,22,30,0.92)', 'rgba(13,13,15,0.97)'] as const,
  navActive: ['#7B61FF', '#FF6B9D'] as const,

  // Centre "Add" button
  addButton: ['#7B61FF', '#FF6B9D'] as const,

  // Header top fade
  headerFade: ['rgba(13,13,15,0.98)', 'rgba(13,13,15,0.80)', 'rgba(13,13,15,0)'] as const,

  // Skeleton shimmer
  skeleton: ['rgba(255,255,255,0.03)', 'rgba(255,255,255,0.10)', 'rgba(255,255,255,0.03)'] as const,

  // Like button glow
  likeGlow: ['#FF4D6A', '#FF6B9D'] as const,
};
