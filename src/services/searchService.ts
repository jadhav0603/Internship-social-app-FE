import auth from '@react-native-firebase/auth';

import {fetchApiWithFallback, markNonRetryable} from '../api/apiClient';

export type UserSearchItem = {
  id?: string;
  _id: string;
  firebaseUid?: string;
  username?: string;
  displayName: string;
  bio: string;
  photoURL: string;
};

export type PostSearchItem = {
  _id: string;
  caption: string;
  location: string;
  mediaUrl: string;
  mediaType?: 'image' | 'video';
  hashtags?: string[];
  likesCount: number;
  commentsCount: number;
  createdAt: string;
};

export type SearchTagItem = {
  _id: string;
  tag: string;
  postsCount: number;
};

export type PlaceSearchItem = {
  _id: string;
  name: string;
  meta: string;
  vibe: string;
  thumbnailUrl?: string;
};

export type SearchResponseData = {
  users: UserSearchItem[];
  posts: PostSearchItem[];
  hashtags: SearchTagItem[];
  places: PlaceSearchItem[];
};

export type SearchResponse = {
  success: true;
  query: string;
  data: SearchResponseData;
  pagination: {
    page: number;
    limit: number;
    hasMore: boolean;
  };
};

export type RecentSearchItem = {
  keyword: string;
  searchedAt: string;
};

export type TrendingSearchItem = {
  keyword: string;
  count: number;
};

type SearchRequestParams = {
  query: string;
  page: number;
  limit: number;
  trackSearch?: boolean;
};

type SearchApiErrorPayload = {
  success?: boolean;
  message?: string;
};

type RecentSearchesResponse = {
  success: boolean;
  recentSearches?: RecentSearchItem[];
  message?: string;
};

type TrendingSearchesResponse = {
  success: boolean;
  trendingSearches?: TrendingSearchItem[];
  message?: string;
};

type ClearRecentSearchesResponse = {
  success: boolean;
  deletedCount?: number;
  message?: string;
};

type SearchResponsePayload = Partial<SearchResponse> &
  SearchApiErrorPayload & {
    data?: Partial<SearchResponseData> | null;
    users?: UserSearchItem[] | null;
    posts?: PostSearchItem[] | null;
    hashtags?: SearchTagItem[] | null;
    tags?: SearchTagItem[] | null;
    places?: PlaceSearchItem[] | null;
  };

const SEARCH_CACHE_TTL_MS = 30_000;
const TRENDING_CACHE_TTL_MS = 120_000;

const searchResponseCache = new Map<string, {expiresAt: number; response: SearchResponse}>();
let trendingSearchesCache: {expiresAt: number; limit: number; items: TrendingSearchItem[]} | null = null;

const getNow = () => Date.now();

const getSearchCacheKey = ({
  limit,
  page,
  query,
}: SearchRequestParams) => `${query.trim().toLowerCase()}::${page}::${limit}`;

const getCachedSearchResponse = (key: string) => {
  const cached = searchResponseCache.get(key);
  if (!cached || cached.expiresAt <= getNow()) {
    searchResponseCache.delete(key);
    return null;
  }

  return cached.response;
};

const setCachedSearchResponse = (key: string, response: SearchResponse) => {
  searchResponseCache.set(key, {
    expiresAt: getNow() + SEARCH_CACHE_TTL_MS,
    response,
  });
};

const getJsonHeaders = (token?: string) => {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  return headers;
};

const getCurrentUserToken = async (required: boolean) => {
  const currentUser = auth().currentUser;

  if (!currentUser) {
    if (required) {
      throw new Error('Please sign in to continue.');
    }

    return '';
  }

  return currentUser.getIdToken();
};

const assertSuccessfulResponse = (
  response: Response,
  payload: SearchApiErrorPayload | null,
  fallbackMessage: string,
) => {
  if (!response.ok || payload?.success === false) {
    throw markNonRetryable(new Error(payload?.message || fallbackMessage));
  }
};

const parseJsonPayload = <TPayload>(responseText: string) => {
  if (!responseText) {
    return null;
  }

  try {
    return JSON.parse(responseText) as TPayload;
  } catch {
    return null;
  }
};

const normalizeSearchData = (
  payload: SearchResponsePayload,
): SearchResponseData => {
  const nestedData = payload.data;

  return {
    users: Array.isArray(nestedData?.users)
      ? nestedData.users
      : Array.isArray(payload.users)
        ? payload.users
        : [],
    posts: Array.isArray(nestedData?.posts)
      ? nestedData.posts
      : Array.isArray(payload.posts)
        ? payload.posts
        : [],
    hashtags: Array.isArray(nestedData?.hashtags)
      ? nestedData.hashtags
      : Array.isArray(payload.hashtags)
        ? payload.hashtags
        : Array.isArray(payload.tags)
          ? payload.tags
          : [],
    places: Array.isArray(nestedData?.places)
      ? nestedData.places
      : Array.isArray(payload.places)
        ? payload.places
        : [],
  };
};

const normalizeSearchResponse = (
  payload: SearchResponsePayload,
  fallbackQuery: string,
  fallbackPage: number,
  fallbackLimit: number,
): SearchResponse => ({
  success: true,
  query: typeof payload.query === 'string' ? payload.query : fallbackQuery,
  data: normalizeSearchData(payload),
  pagination: {
    page:
      typeof payload.pagination?.page === 'number'
        ? payload.pagination.page
        : fallbackPage,
    limit:
      typeof payload.pagination?.limit === 'number'
        ? payload.pagination.limit
        : fallbackLimit,
    hasMore:
      typeof payload.pagination?.hasMore === 'boolean'
        ? payload.pagination.hasMore
        : false,
  },
});

export const getSearchResults = async ({
  limit,
  page,
  trackSearch = false,
  query,
}: SearchRequestParams): Promise<SearchResponse> => {
  const normalizedQuery = query.trim();
  const cacheKey = getSearchCacheKey({
    limit,
    page,
    query: normalizedQuery,
  });

  if (!trackSearch) {
    const cachedResponse = getCachedSearchResponse(cacheKey);

    if (cachedResponse) {
      return cachedResponse;
    }
  }

  const token = await getCurrentUserToken(false);
  const shouldTrackSearch = trackSearch && normalizedQuery.length >= 2;
  const searchParams = new URLSearchParams({
    q: normalizedQuery,
    page: `${page}`,
    limit: `${limit}`,
    persistRecent: shouldTrackSearch ? 'true' : 'false',
  });

  const response = await fetchApiWithFallback(`/search?${searchParams.toString()}`, {
    method: 'GET',
    headers: getJsonHeaders(token),
  });

  const responseText = await response.text();
  const payload = parseJsonPayload<SearchResponsePayload>(responseText);
  assertSuccessfulResponse(response, payload, 'Unable to load search results right now.');

  if (!payload) {
    throw new Error('Search response was empty.');
  }

  const normalizedResponse = normalizeSearchResponse(
    payload,
    normalizedQuery,
    page,
    limit,
  );

  if (!trackSearch) {
    setCachedSearchResponse(cacheKey, normalizedResponse);
  }

  return normalizedResponse;
};

export const getRecentSearches = async () => {
  const token = await getCurrentUserToken(true);
  const response = await fetchApiWithFallback('/search/recent', {
    method: 'GET',
    headers: getJsonHeaders(token),
  });

  const payload = parseJsonPayload<RecentSearchesResponse>(await response.text());
  assertSuccessfulResponse(response, payload, 'Unable to load recent searches right now.');

  return Array.isArray(payload?.recentSearches) ? payload.recentSearches : [];
};

export const clearRecentSearches = async () => {
  const token = await getCurrentUserToken(true);
  const response = await fetchApiWithFallback('/search/recent', {
    method: 'DELETE',
    headers: getJsonHeaders(token),
  });

  const payload = parseJsonPayload<ClearRecentSearchesResponse>(await response.text());
  assertSuccessfulResponse(response, payload, 'Unable to clear recent searches right now.');

  return {
    deletedCount: payload?.deletedCount || 0,
  };
};

export const getTrendingSearches = async (limit = 10) => {
  if (
    trendingSearchesCache &&
    trendingSearchesCache.limit >= limit &&
    trendingSearchesCache.expiresAt > getNow()
  ) {
    return trendingSearchesCache.items.slice(0, limit);
  }

  const searchParams = new URLSearchParams({
    limit: `${limit}`,
  });

  const response = await fetchApiWithFallback(`/search/trending?${searchParams.toString()}`, {
    method: 'GET',
    headers: getJsonHeaders(),
  });

  const payload = parseJsonPayload<TrendingSearchesResponse>(await response.text());
  assertSuccessfulResponse(response, payload, 'Unable to load trending searches right now.');

  const items = Array.isArray(payload?.trendingSearches) ? payload.trendingSearches : [];
  trendingSearchesCache = {
    expiresAt: getNow() + TRENDING_CACHE_TTL_MS,
    limit,
    items,
  };

  return items;
};
