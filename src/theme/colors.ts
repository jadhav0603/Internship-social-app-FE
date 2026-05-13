import {getThemeModeRuntime} from './themeRuntime';

const darkPalette = {
  bg: {
    primary: '#0D0D0F',
    secondary: '#121218',
    tertiary: '#1A1A22',
    elevated: '#1E1E28',
  },
  glass: {
    surface: 'rgba(255,255,255,0.06)',
    surfaceLight: 'rgba(255,255,255,0.10)',
    surfaceHover: 'rgba(255,255,255,0.09)',
    border: 'rgba(255,255,255,0.10)',
    borderBright: 'rgba(255,255,255,0.18)',
    borderSubtle: 'rgba(255,255,255,0.06)',
  },
  text: {
    primary: '#FFFFFF',
    secondary: 'rgba(255,255,255,0.65)',
    tertiary: 'rgba(255,255,255,0.40)',
    muted: 'rgba(255,255,255,0.25)',
    inverse: '#0D0D0F',
  },
  accent: {
    blue: '#4F7CFF',
    blueLight: '#7FA6FF',
    blueDark: '#315CE0',
    purple: '#7B61FF',
    purpleLight: '#9B84FF',
    purpleDark: '#5A42E0',
    pink: '#FF6B9D',
    pinkLight: '#FF8FB5',
    teal: '#4ECDC4',
    orange: '#FF9F43',
    gold: '#FFD700',
  },
  like: '#FF4D6A',
  success: '#4CD964',
  warning: '#FFD700',
  error: '#FF3B30',
  overlay: {
    light: 'rgba(0,0,0,0.25)',
    medium: 'rgba(0,0,0,0.50)',
    dark: 'rgba(0,0,0,0.72)',
  },
  transparent: 'transparent',
  white: '#FFFFFF',
  black: '#000000',
} as const;

const lightPalette = {
  bg: {
    primary: '#FFFFFF',
    secondary: '#F6F6F8',
    tertiary: '#ECECF1',
    elevated: '#E4E5EC',
  },
  glass: {
    surface: 'rgba(0,0,0,0.06)',
    surfaceLight: 'rgba(0,0,0,0.10)',
    surfaceHover: 'rgba(0,0,0,0.09)',
    border: 'rgba(0,0,0,0.10)',
    borderBright: 'rgba(0,0,0,0.18)',
    borderSubtle: 'rgba(0,0,0,0.06)',
  },
  text: {
    primary: '#000000',
    secondary: 'rgba(0,0,0,0.65)',
    tertiary: 'rgba(0,0,0,0.40)',
    muted: 'rgba(0,0,0,0.25)',
    inverse: '#FFFFFF',
  },
  accent: darkPalette.accent,
  like: darkPalette.like,
  success: darkPalette.success,
  warning: darkPalette.warning,
  error: darkPalette.error,
  overlay: {
    light: 'rgba(255,255,255,0.25)',
    medium: 'rgba(255,255,255,0.50)',
    dark: 'rgba(255,255,255,0.72)',
  },
  transparent: 'transparent',
  white: '#000000',
  black: '#FFFFFF',
} as const;

const getPalette = () => (getThemeModeRuntime() === 'dark' ? darkPalette : lightPalette);

export const Colors = {
  bg: {
    get primary() {
      return getPalette().bg.primary;
    },
    get secondary() {
      return getPalette().bg.secondary;
    },
    get tertiary() {
      return getPalette().bg.tertiary;
    },
    get elevated() {
      return getPalette().bg.elevated;
    },
  },
  glass: {
    get surface() {
      return getPalette().glass.surface;
    },
    get surfaceLight() {
      return getPalette().glass.surfaceLight;
    },
    get surfaceHover() {
      return getPalette().glass.surfaceHover;
    },
    get border() {
      return getPalette().glass.border;
    },
    get borderBright() {
      return getPalette().glass.borderBright;
    },
    get borderSubtle() {
      return getPalette().glass.borderSubtle;
    },
  },
  text: {
    get primary() {
      return getPalette().text.primary;
    },
    get secondary() {
      return getPalette().text.secondary;
    },
    get tertiary() {
      return getPalette().text.tertiary;
    },
    get muted() {
      return getPalette().text.muted;
    },
    get inverse() {
      return getPalette().text.inverse;
    },
  },
  accent: {
    get blue() {
      return getPalette().accent.blue;
    },
    get blueLight() {
      return getPalette().accent.blueLight;
    },
    get blueDark() {
      return getPalette().accent.blueDark;
    },
    get purple() {
      return getPalette().accent.purple;
    },
    get purpleLight() {
      return getPalette().accent.purpleLight;
    },
    get purpleDark() {
      return getPalette().accent.purpleDark;
    },
    get pink() {
      return getPalette().accent.pink;
    },
    get pinkLight() {
      return getPalette().accent.pinkLight;
    },
    get teal() {
      return getPalette().accent.teal;
    },
    get orange() {
      return getPalette().accent.orange;
    },
    get gold() {
      return getPalette().accent.gold;
    },
  },
  get like() {
    return getPalette().like;
  },
  get success() {
    return getPalette().success;
  },
  get warning() {
    return getPalette().warning;
  },
  get error() {
    return getPalette().error;
  },
  overlay: {
    get light() {
      return getPalette().overlay.light;
    },
    get medium() {
      return getPalette().overlay.medium;
    },
    get dark() {
      return getPalette().overlay.dark;
    },
  },
  get transparent() {
    return getPalette().transparent;
  },
  get white() {
    return getPalette().white;
  },
  get black() {
    return getPalette().black;
  },
};

