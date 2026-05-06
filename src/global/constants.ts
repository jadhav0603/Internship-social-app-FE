// ─────────────────────────────────────────────
//  Global Constants
// ─────────────────────────────────────────────
import { Dimensions } from 'react-native';

const { width, height } = Dimensions.get('window');

export const SCREEN_WIDTH  = width;
export const SCREEN_HEIGHT = height;

export const ANIMATION = {
  fast:   150,
  normal: 250,
  slow:   400,
  spring: {
    damping:   15,
    stiffness: 180,
    mass:      0.8,
  },
};

export const BLUR = {
  header: 20,
  card:   18,
  nav:    22,
};

export const STORY = {
  size:        66,
  ringWidth:   2.5,
  innerGap:    3,
  avatarSize:  58,
  addIconSize: 18,
};

export const POST = {
  cardMarginH: 16,
  cardGap:     14,
  imageRatio:  1,   // 1 = square
};

export const NAV = {
  height:       68,
  bottomOffset: 20,
  paddingH:     18,
};

export const HEADER = {
  height: 58,
};

export const API_BASE_URL = 'https://api.socialapp.dev/v1';
export const POSTS_PER_PAGE = 10;
