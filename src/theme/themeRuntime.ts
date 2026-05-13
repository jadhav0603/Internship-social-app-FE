import {processColor, StyleSheet} from 'react-native';

export type ThemeMode = 'dark' | 'light';

let currentThemeMode: ThemeMode = 'dark';
let preprocessorsInstalled = false;

const HEX_MAP_LIGHT: Record<string, string> = {
  '#0d0d0f': '#ffffff',
  '#121218': '#f6f6f8',
  '#1a1a22': '#ececf1',
  '#1e1e28': '#e4e5ec',
  '#2a171d': '#ffe9ee',
  '#5a2833': '#f7c7d3',
};

type ParsedColor = {
  alpha: number;
  red: number;
  green: number;
  blue: number;
};

const COLOR_STYLE_PROPS = [
  'backgroundColor',
  'borderBlockColor',
  'borderBlockEndColor',
  'borderBlockStartColor',
  'borderBottomColor',
  'borderColor',
  'borderEndColor',
  'borderLeftColor',
  'borderRightColor',
  'borderStartColor',
  'borderTopColor',
  'color',
  'outlineColor',
  'overlayColor',
  'shadowColor',
  'textDecorationColor',
  'textShadowColor',
  'tintColor',
] as const;
type ColorStyleProp = (typeof COLOR_STYLE_PROPS)[number];

const TEXT_COLOR_STYLE_PROPS: ReadonlySet<ColorStyleProp> = new Set([
  'color',
  'textDecorationColor',
  'textShadowColor',
  'tintColor',
  'outlineColor',
]);

const BORDER_COLOR_STYLE_PROPS: ReadonlySet<ColorStyleProp> = new Set([
  'borderBlockColor',
  'borderBlockEndColor',
  'borderBlockStartColor',
  'borderBottomColor',
  'borderColor',
  'borderEndColor',
  'borderLeftColor',
  'borderRightColor',
  'borderStartColor',
  'borderTopColor',
]);

const BACKGROUND_COLOR_STYLE_PROPS: ReadonlySet<ColorStyleProp> = new Set([
  'backgroundColor',
  'overlayColor',
  'shadowColor',
]);

const normalizeColorString = (value: string): string =>
  value.trim().toLowerCase().replace(/\s+/g, '');

const clampChannel = (value: number): number => {
  if (value < 0) {
    return 0;
  }
  if (value > 255) {
    return 255;
  }
  return Math.round(value);
};

const roundAlpha = (value: number): number => Math.max(0, Math.min(1, Number(value.toFixed(3))));

const parseColor = (colorValue: string): ParsedColor | null => {
  const processed = processColor(colorValue);
  if (typeof processed !== 'number') {
    return null;
  }

  const argb = processed >>> 0;
  return {
    alpha: (argb >>> 24) & 255,
    red: (argb >>> 16) & 255,
    green: (argb >>> 8) & 255,
    blue: argb & 255,
  };
};

const toColorString = ({alpha, red, green, blue}: ParsedColor): string => {
  const safeRed = clampChannel(red);
  const safeGreen = clampChannel(green);
  const safeBlue = clampChannel(blue);
  const safeAlpha = clampChannel(alpha);

  if (safeAlpha >= 255) {
    return `rgb(${safeRed},${safeGreen},${safeBlue})`;
  }

  return `rgba(${safeRed},${safeGreen},${safeBlue},${roundAlpha(safeAlpha / 255)})`;
};

const mapRgbaLight = (normalizedColor: string, styleProp: ColorStyleProp): string | null => {
  const match = normalizedColor.match(
    /^rgba?\((\d+),(\d+),(\d+)(?:,([0-9]*\.?[0-9]+))?\)$/,
  );

  if (!match) {
    return null;
  }

  const red = Number(match[1]);
  const green = Number(match[2]);
  const blue = Number(match[3]);
  const alpha = match[4];
  const hasAlpha = alpha !== undefined;

  if (red === 255 && green === 255 && blue === 255) {
    // Keep opaque white backgrounds white in light mode.
    if (
      BACKGROUND_COLOR_STYLE_PROPS.has(styleProp) &&
      (!hasAlpha || Number(alpha) >= 0.97)
    ) {
      return null;
    }

    return hasAlpha ? `rgba(0,0,0,${alpha})` : 'rgb(0,0,0)';
  }

  return null;
};

const mapParsedColorLight = (
  parsedColor: ParsedColor,
  styleProp: ColorStyleProp,
): ParsedColor | null => {
  if (parsedColor.alpha === 0) {
    return null;
  }

  const {red, green, blue} = parsedColor;
  const maxChannel = Math.max(red, green, blue);
  const minChannel = Math.min(red, green, blue);
  const channelRange = maxChannel - minChannel;
  const saturation = maxChannel === 0 ? 0 : channelRange / maxChannel;
  const luminance = (0.2126 * red + 0.7152 * green + 0.0722 * blue) / 255;
  const isNearWhite = red >= 245 && green >= 245 && blue >= 245;
  const isNearBlack = red <= 22 && green <= 22 && blue <= 22;
  const shouldInvertDarkToLight =
    isNearBlack ||
    luminance <= 0.28 ||
    (luminance <= 0.4 && saturation <= 0.18);
  const shouldInvertLightToDark = isNearWhite || (luminance >= 0.88 && saturation <= 0.24);

  if (TEXT_COLOR_STYLE_PROPS.has(styleProp)) {
    if (!shouldInvertLightToDark) {
      return null;
    }

    return {
      alpha: parsedColor.alpha,
      red: 255 - red,
      green: 255 - green,
      blue: 255 - blue,
    };
  }

  if (BACKGROUND_COLOR_STYLE_PROPS.has(styleProp)) {
    if (!shouldInvertDarkToLight) {
      return null;
    }

    return {
      alpha: parsedColor.alpha,
      red: 255 - red,
      green: 255 - green,
      blue: 255 - blue,
    };
  }

  if (BORDER_COLOR_STYLE_PROPS.has(styleProp)) {
    if (!shouldInvertDarkToLight && !shouldInvertLightToDark) {
      return null;
    }

    return {
      alpha: parsedColor.alpha,
      red: 255 - red,
      green: 255 - green,
      blue: 255 - blue,
    };
  }

  if (!shouldInvertDarkToLight && !shouldInvertLightToDark) {
    return null;
  }

  return {
    alpha: parsedColor.alpha,
    red: 255 - red,
    green: 255 - green,
    blue: 255 - blue,
  };
};

export const setThemeModeRuntime = (mode: ThemeMode): void => {
  currentThemeMode = mode;
};

export const getThemeModeRuntime = (): ThemeMode => currentThemeMode;

export const mapThemeColor = (colorValue: string, styleProp?: ColorStyleProp): string => {
  if (currentThemeMode === 'dark') {
    return colorValue;
  }

  if (!styleProp) {
    return colorValue;
  }

  const normalized = normalizeColorString(colorValue);
  const explicitMap = HEX_MAP_LIGHT[normalized];
  if (explicitMap) {
    return explicitMap;
  }

  const rgbaMap = mapRgbaLight(normalized, styleProp);
  if (rgbaMap) {
    return rgbaMap;
  }

  const parsedColor = parseColor(colorValue);
  if (!parsedColor) {
    return colorValue;
  }

  const mappedParsedColor = mapParsedColorLight(parsedColor, styleProp);
  if (!mappedParsedColor) {
    return colorValue;
  }

  return toColorString(mappedParsedColor);
};

export const installThemeColorPreprocessors = (): void => {
  if (preprocessorsInstalled) {
    return;
  }

  COLOR_STYLE_PROPS.forEach(styleProp => {
    StyleSheet.setStyleAttributePreprocessor(styleProp, (value: unknown) => {
      if (typeof value === 'string') {
        return processColor(mapThemeColor(value, styleProp));
      }
      return processColor(value as Parameters<typeof processColor>[0]);
    });
  });
  preprocessorsInstalled = true;
};
