import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  fallbackRecentSearches,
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

export const loadRecentSearches = async () => {
  try {
    const storedValue = await AsyncStorage.getItem(SEARCH_RECENTS_STORAGE_KEY);

    if (!storedValue) {
      return fallbackRecentSearches;
    }

    const parsedValue = JSON.parse(storedValue) as unknown;
    if (!Array.isArray(parsedValue)) {
      return fallbackRecentSearches;
    }

    const sanitizedSearches = parsedValue
      .filter((item): item is string => typeof item === 'string')
      .map(item => normalizeSearchQuery(item))
      .filter(Boolean);

    return sanitizedSearches.length > 0 ? sanitizedSearches.slice(0, SEARCH_MAX_RECENTS) : [];
  } catch {
    return fallbackRecentSearches;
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

