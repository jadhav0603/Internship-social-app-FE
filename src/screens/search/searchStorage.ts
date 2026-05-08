import {NativeModules, TurboModuleRegistry} from 'react-native';

import {
  SEARCH_MAX_RECENTS,
  SEARCH_RECENTS_STORAGE_KEY,
} from './data';
import {normalizeSearchKey, normalizeSearchQuery} from './search.utils';

type StorageAdapter = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
};

type NativeStorageModule = {
  getItem?: (key: string) => Promise<string | null>;
  setItem?: (key: string, value: string) => Promise<void>;
  multiGet?: (
    keys: string[],
    callback: (
      errors?: readonly unknown[] | null,
      result?: readonly [string, string | null][],
    ) => void,
  ) => void;
  multiSet?: (
    entries: [string, string][],
    callback: (errors?: readonly unknown[] | null) => void,
  ) => void;
};

const inMemoryStorage = new Map<string, string>();
let hasWarnedAboutStorageFallback = false;

const warnAboutStorageFallback = () => {
  if (hasWarnedAboutStorageFallback) {
    return;
  }

  hasWarnedAboutStorageFallback = true;
  console.warn(
    'AsyncStorage native module is unavailable. Search recents will only persist for the current app session until the app is rebuilt.',
  );
};

const getStorageAdapter = (): StorageAdapter => {
  const nativeStorageModule =
    (TurboModuleRegistry
      ? (TurboModuleRegistry.get('PlatformLocalStorage') as NativeStorageModule | null) ||
        (TurboModuleRegistry.get('RNC_AsyncSQLiteDBStorage') as NativeStorageModule | null) ||
        (TurboModuleRegistry.get('RNCAsyncStorage') as NativeStorageModule | null)
      : null) ??
    NativeModules.PlatformLocalStorage ??
    NativeModules.RNC_AsyncSQLiteDBStorage ??
    NativeModules.RNCAsyncStorage ??
    NativeModules.AsyncSQLiteDBStorage ??
    NativeModules.AsyncLocalStorage ??
    null;

  if (
    nativeStorageModule &&
    typeof nativeStorageModule.getItem === 'function' &&
    typeof nativeStorageModule.setItem === 'function'
  ) {
    return {
      getItem: key => nativeStorageModule.getItem!(key),
      setItem: (key, value) => nativeStorageModule.setItem!(key, value),
    };
  }

  if (
    nativeStorageModule &&
    typeof nativeStorageModule.multiGet === 'function' &&
    typeof nativeStorageModule.multiSet === 'function'
  ) {
    return {
      getItem: key =>
        new Promise((resolve, reject) => {
          nativeStorageModule.multiGet?.(
            [key],
            (
              errors?: readonly unknown[] | null,
              result?: readonly [string, string | null][],
            ) => {
            if (errors?.length) {
              reject(errors[0]);
              return;
            }

            resolve(result?.[0]?.[1] ?? null);
            },
          );
        }),
      setItem: (key, value) =>
        new Promise((resolve, reject) => {
          nativeStorageModule.multiSet?.(
            [[key, value]],
            (errors?: readonly unknown[] | null) => {
            if (errors?.length) {
              reject(errors[0]);
              return;
            }

            resolve();
            },
          );
        }),
    };
  }

  warnAboutStorageFallback();

  return {
    getItem: async key => inMemoryStorage.get(key) ?? null,
    setItem: async (key, value) => {
      inMemoryStorage.set(key, value);
    },
  };
};

const buildRecentSearches = (query: string, current: string[]) => {
  const normalizedQuery = normalizeSearchQuery(query);

  if (!normalizedQuery) {
    return current;
  }

  const queryKey = normalizeSearchKey(normalizedQuery);
  const deduped = current.filter(item => normalizeSearchKey(item) !== queryKey);

  return [normalizedQuery, ...deduped].slice(0, SEARCH_MAX_RECENTS);
};

const sanitizeRecentSearches = (value: unknown) => {
  if (!Array.isArray(value)) {
    return [];
  }

  const seen = new Set<string>();

  return value
    .filter((item): item is string => typeof item === 'string')
    .map(item => normalizeSearchQuery(item))
    .filter(item => {
      if (!item) {
        return false;
      }

      const key = normalizeSearchKey(item);
      if (seen.has(key)) {
        return false;
      }

      seen.add(key);
      return true;
    })
    .slice(0, SEARCH_MAX_RECENTS);
};

export const loadRecentSearches = async () => {
  try {
    const storedValue = await getStorageAdapter().getItem(
      SEARCH_RECENTS_STORAGE_KEY,
    );

    if (!storedValue) {
      return [];
    }

    const parsedValue = JSON.parse(storedValue) as unknown;
    return sanitizeRecentSearches(parsedValue);
  } catch {
    return [];
  }
};

export const saveRecentSearch = async (query: string, current: string[]) => {
  const nextSearches = buildRecentSearches(query, current);

  try {
    await getStorageAdapter().setItem(
      SEARCH_RECENTS_STORAGE_KEY,
      JSON.stringify(nextSearches),
    );
  } catch {
    return nextSearches;
  }

  return nextSearches;
};

export const removeRecentSearch = async (query: string, current: string[]) => {
  const queryKey = normalizeSearchKey(query);
  const nextSearches = current.filter(
    item => normalizeSearchKey(item) !== queryKey,
  );

  try {
    await getStorageAdapter().setItem(
      SEARCH_RECENTS_STORAGE_KEY,
      JSON.stringify(nextSearches),
    );
  } catch {
    return nextSearches;
  }

  return nextSearches;
};

export const clearRecentSearches = async () => {
  try {
    await getStorageAdapter().setItem(
      SEARCH_RECENTS_STORAGE_KEY,
      JSON.stringify([]),
    );
  } catch {
    return [];
  }

  return [];
};

