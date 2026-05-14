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

const THEME_MODE_STORAGE_PREFIX = '@socialapp/theme-mode';

type AsyncStorageModule = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
};

let asyncStorageModule: AsyncStorageModule | null | undefined;

const getAsyncStorage = (): AsyncStorageModule | null => {
  if (asyncStorageModule !== undefined) {
    return asyncStorageModule;
  }

  try {
    const moduleRef = require('@react-native-async-storage/async-storage');
    asyncStorageModule = (moduleRef.default || moduleRef) as AsyncStorageModule;
  } catch {
    asyncStorageModule = null;
  }

  return asyncStorageModule;
};

const getThemeStorageKey = (uid?: string | null): string =>
  uid ? `${THEME_MODE_STORAGE_PREFIX}:${uid}` : `${THEME_MODE_STORAGE_PREFIX}:guest`;

const isThemeMode = (value: string | null): value is ThemeMode =>
  value === 'dark' || value === 'light';

const loadStoredThemeMode = async (uid?: string | null): Promise<ThemeMode | null> => {
  const storage = getAsyncStorage();
  if (!storage) {
    return null;
  }

  try {
    const storedValue = await storage.getItem(getThemeStorageKey(uid));
    return isThemeMode(storedValue) ? storedValue : null;
  } catch {
    return null;
  }
};

const persistThemeModeLocally = async (
  mode: ThemeMode,
  uid?: string | null,
): Promise<void> => {
  const storage = getAsyncStorage();
  if (!storage) {
    return;
  }

  try {
    await storage.setItem(getThemeStorageKey(uid), mode);
  } catch {
    // Best effort local persistence.
  }
};

export const ThemeProvider: React.FC<ThemeProviderProps> = ({children}) => {
  const [themeMode, setThemeModeState] = useState<ThemeMode>('dark');

  useEffect(() => {
    setThemeModeRuntime('dark');
    Appearance.setColorScheme('dark');
    let mounted = true;

    const hydrateTheme = async () => {
      const currentUser = auth().currentUser;
      const localThemeMode = await loadStoredThemeMode(currentUser?.uid);

      if (localThemeMode) {
        if (mounted) {
          setThemeModeState(localThemeMode);
          setThemeModeRuntime(localThemeMode);
          Appearance.setColorScheme(localThemeMode);
        }
      }

      if (!currentUser) {
        if (mounted) {
          setThemeModeState(localThemeMode ?? 'dark');
          setThemeModeRuntime(localThemeMode ?? 'dark');
          Appearance.setColorScheme(localThemeMode ?? 'dark');
        }
        if (!localThemeMode) {
          await persistThemeModeLocally('dark');
        }
        return;
      }

      try {
        const settings = await loadSettings();
        const resolvedThemeMode = localThemeMode ?? settings.themeMode ?? 'dark';

        if (mounted) {
          setThemeModeState(resolvedThemeMode);
          setThemeModeRuntime(resolvedThemeMode);
          Appearance.setColorScheme(resolvedThemeMode);
        }

        await persistThemeModeLocally(resolvedThemeMode, currentUser.uid);
        await saveThemeMode(resolvedThemeMode);
      } catch {
        if (mounted) {
          const fallbackThemeMode = localThemeMode ?? 'dark';
          setThemeModeState(fallbackThemeMode);
          setThemeModeRuntime(fallbackThemeMode);
          Appearance.setColorScheme(fallbackThemeMode);
        }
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
    await persistThemeModeLocally(mode, auth().currentUser?.uid);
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
