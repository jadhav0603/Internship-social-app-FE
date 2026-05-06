// ─────────────────────────────────────────────
//  Glassmorphism Style Presets
// ─────────────────────────────────────────────
import { Platform } from 'react-native';

export const Glass = {
  blurIntensity: 20,
  blurType:      'dark' as const,

  // Main post/story card
  card: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth:     1,
    borderColor:     'rgba(255,255,255,0.10)',
    borderRadius:    20,
    overflow:        'hidden' as const,
  },

  // Header glass
  header: {
    backgroundColor: Platform.OS === 'ios'
      ? 'rgba(13,13,15,0.72)'
      : 'rgba(13,13,15,0.94)',
    borderBottomWidth: 0.5,
    borderBottomColor: 'rgba(255,255,255,0.08)',
  },

  // Floating bottom navigation
  nav: {
    backgroundColor: Platform.OS === 'ios'
      ? 'rgba(18,18,26,0.82)'
      : 'rgba(18,18,26,0.95)',
    borderWidth:  1,
    borderColor:  'rgba(255,255,255,0.10)',
    borderRadius: 30,
  },

  // Small glass icon button
  iconButton: {
    backgroundColor: 'rgba(255,255,255,0.10)',
    borderWidth:     1,
    borderColor:     'rgba(255,255,255,0.14)',
    borderRadius:    999,
    width:           38,
    height:          38,
    alignItems:      'center'  as const,
    justifyContent:  'center'  as const,
  },

  // Pill badge / tag
  pill: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth:     1,
    borderColor:     'rgba(255,255,255,0.12)',
    borderRadius:    999,
    paddingVertical: 4,
    paddingHorizontal: 10,
  },
};
