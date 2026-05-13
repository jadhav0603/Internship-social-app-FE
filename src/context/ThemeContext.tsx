import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import auth from '@react-native-firebase/auth';
import {Appearance} from 'react-native';
import {loadSettings, saveThemeMode, ThemeMode} from '../services/settingsService';
import {setThemeModeRuntime} from '../theme/themeRuntime';

type ThemeContextValue = {
  themeMode: ThemeMode;
  isDarkMode: boolean;
  toggleTheme: () => void;
  setThemeMode: (mode: ThemeMode) => Promise<void>;
};

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

type ThemeProviderProps = {
  children: React.ReactNode;
};

export const ThemeProvider: React.FC<ThemeProviderProps> = ({children}) => {
  const [themeMode, setThemeModeState] = useState<ThemeMode>('dark');

  useEffect(() => {
    setThemeModeRuntime('dark');
    Appearance.setColorScheme('dark');
    let mounted = true;

    const hydrateTheme = async () => {
      if (!auth().currentUser) {
        if (mounted) {
          setThemeModeState('dark');
          setThemeModeRuntime('dark');
          Appearance.setColorScheme('dark');
        }
        return;
      }

      try {
        const settings = await loadSettings();
        if (mounted) {
          setThemeModeState(settings.themeMode);
          setThemeModeRuntime(settings.themeMode);
          Appearance.setColorScheme(settings.themeMode);
        }
      } catch {
        // Keep app usable even if a settings read fails.
      }
    };

    void hydrateTheme();
    const unsubscribe = auth().onAuthStateChanged(() => {
      void hydrateTheme();
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  const setThemeMode = useCallback(async (mode: ThemeMode) => {
    setThemeModeState(mode);
    setThemeModeRuntime(mode);
    Appearance.setColorScheme(mode);
    try {
      await saveThemeMode(mode);
    } catch {
      // Best effort save.
    }
  }, []);

  const toggleTheme = useCallback(() => {
    const nextMode: ThemeMode = themeMode === 'dark' ? 'light' : 'dark';
    void setThemeMode(nextMode);
  }, [setThemeMode, themeMode]);

  const value = useMemo(
    () => ({
      themeMode,
      isDarkMode: themeMode === 'dark',
      toggleTheme,
      setThemeMode,
    }),
    [setThemeMode, themeMode, toggleTheme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useTheme = (): ThemeContextValue => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider.');
  }
  return context;
};
