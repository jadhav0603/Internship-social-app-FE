import {
  SearchPagination,
  SearchResultsByType,
  SearchSuggestion,
  SearchTabKey,
} from './data';

export const normalizeSearchQuery = (value: string) => value.replace(/\s+/g, ' ').trim();

export const normalizeSearchKey = (value: string) => normalizeSearchQuery(value).toLowerCase();

export const escapeSearchPattern = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const createEmptySearchResults = (): SearchResultsByType => ({
  accounts: [],
  posts: [],
  places: [],
  tags: [],
});

export const createInitialPagination = (limit: number): SearchPagination => ({
  page: 0,
  limit,
  hasMore: false,
  total: null,
});

const mergeById = <T extends {id: string}>(current: T[], incoming: T[]) => {
  const seen = new Set<string>();

  return [...current, ...incoming].filter(item => {
    if (seen.has(item.id)) {
      return false;
    }

    seen.add(item.id);
    return true;
  });
};

export const mergeSearchResults = (
  current: SearchResultsByType,
  incoming: SearchResultsByType,
): SearchResultsByType => ({
  accounts: mergeById(current.accounts, incoming.accounts),
  posts: mergeById(current.posts, incoming.posts),
  places: mergeById(current.places, incoming.places),
  tags: mergeById(current.tags, incoming.tags),
});

export const hasSearchResults = (results: SearchResultsByType) =>
  results.accounts.length > 0 ||
  results.posts.length > 0 ||
  results.places.length > 0 ||
  results.tags.length > 0;

export const getResultCountForTab = (
  results: SearchResultsByType,
  activeTab: SearchTabKey,
) => {
  if (activeTab === 'Accounts') {
    return results.accounts.length;
  }

  if (activeTab === 'Posts') {
    return results.posts.length;
  }

  if (activeTab === 'Places') {
    return results.places.length;
  }

  if (activeTab === 'Tags') {
    return results.tags.length;
  }

  return (
    results.accounts.length +
    results.posts.length +
    results.places.length +
    results.tags.length
  );
};

const createSuggestion = (
  label: string,
  source: SearchSuggestion['source'],
  subtitle?: string,
): SearchSuggestion | null => {
  const normalizedLabel = normalizeSearchQuery(label);

  if (!normalizedLabel) {
    return null;
  }

  return {
    id: `${source}-${normalizeSearchKey(normalizedLabel)}`,
    label: normalizedLabel,
    source,
    subtitle,
  };
};

export const buildSearchSuggestions = ({
  query,
  recentSearches,
  results,
  trendingSearches,
}: {
  query: string;
  recentSearches: string[];
  results: SearchResultsByType;
  trendingSearches: string[];
}) => {
  const normalizedQuery = normalizeSearchKey(query);

  if (!normalizedQuery) {
    return [];
  }

  const pool: Array<SearchSuggestion | null> = [
    ...recentSearches.map(item => createSuggestion(item, 'recent', 'Recent search')),
    ...trendingSearches.map(item => createSuggestion(item, 'trending', 'Trending now')),
    ...results.accounts.map(account =>
      createSuggestion(account.handle || account.name, 'account', account.name),
    ),
    ...results.posts.map(post =>
      createSuggestion(post.title, 'post', post.subtitle || 'Post result'),
    ),
    ...results.places.map(place =>
      createSuggestion(place.name, 'place', place.meta),
    ),
    ...results.tags.map(tag =>
      createSuggestion(tag.tag, 'tag', tag.posts),
    ),
  ];

  const seen = new Set<string>();

  return pool
    .filter((suggestion): suggestion is SearchSuggestion => Boolean(suggestion))
    .filter(suggestion => normalizeSearchKey(suggestion.label).includes(normalizedQuery))
    .filter(suggestion => {
      const key = normalizeSearchKey(suggestion.label);

      if (seen.has(key)) {
        return false;
      }

      seen.add(key);
      return true;
    })
    .slice(0, 6);
};
