import {NativeModules, TurboModuleRegistry} from 'react-native';

const SEEN_FRIEND_REQUEST_IDS_KEY = '@notifications/seenFriendRequestIds';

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

  return {
    getItem: async key => inMemoryStorage.get(key) ?? null,
    setItem: async (key, value) => {
      inMemoryStorage.set(key, value);
    },
  };
};

/**
 * Load the set of friend request IDs that have been "seen" (shown to the user)
 * so they are not re-displayed as unread on subsequent app launches.
 */
export const loadSeenFriendRequestIds = async (): Promise<Set<string>> => {
  try {
    const stored = await getStorageAdapter().getItem(SEEN_FRIEND_REQUEST_IDS_KEY);
    if (!stored) {
      return new Set();
    }
    const parsed = JSON.parse(stored) as unknown;
    if (!Array.isArray(parsed)) {
      return new Set();
    }
    return new Set(parsed.filter((id): id is string => typeof id === 'string'));
  } catch {
    return new Set();
  }
};

/**
 * Merge the given IDs into the persisted set of seen friend request IDs.
 * Keeps the set bounded to avoid unbounded growth (cap at 500 entries,
 * keeping only the most-recently added ones).
 */
export const saveSeenFriendRequestIds = async (ids: string[]): Promise<void> => {
  try {
    const existing = await loadSeenFriendRequestIds();
    ids.forEach(id => existing.add(id));
    // Cap at 500 to avoid unbounded growth
    const capped = [...existing].slice(-500);
    await getStorageAdapter().setItem(
      SEEN_FRIEND_REQUEST_IDS_KEY,
      JSON.stringify(capped),
    );
  } catch {
    // non-critical
  }
};
