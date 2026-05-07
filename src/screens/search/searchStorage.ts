import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  SEARCH_MAX_RECENTS,
  SEARCH_RECENTS_STORAGE_KEY,
} from './data';
import {normalizeSearchKey, normalizeSearchQuery} from './search.utils';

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
    const storedValue = await AsyncStorage.getItem(SEARCH_RECENTS_STORAGE_KEY);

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
    await AsyncStorage.setItem(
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
    await AsyncStorage.setItem(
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
    await AsyncStorage.setItem(SEARCH_RECENTS_STORAGE_KEY, JSON.stringify([]));
  } catch {
    return [];
  }

  return [];
};

