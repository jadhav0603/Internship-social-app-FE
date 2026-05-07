import auth from '@react-native-firebase/auth';

import {API_BASE_URL} from '../config/api';

export type UserSearchItem = {
  _id: string;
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

export type SearchResponse = {
  success: true;
  query: string;
  users: UserSearchItem[];
  posts: PostSearchItem[];
  tags?: SearchTagItem[];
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
  persistRecent?: boolean;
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

const parseJsonResponse = async <TPayload>(response: Response) => {
  const responseText = await response.text();

  if (!responseText) {
    return null;
  }

  try {
    return JSON.parse(responseText) as TPayload;
  } catch {
    return null;
  }
};

const assertSuccessfulResponse = (
  response: Response,
  payload: SearchApiErrorPayload | null,
  fallbackMessage: string,
) => {
  if (!response.ok || payload?.success === false) {
    throw new Error(payload?.message || fallbackMessage);
  }
};

export const getSearchResults = async ({
  limit,
  page,
  persistRecent = false,
  query,
}: SearchRequestParams): Promise<SearchResponse> => {
  const token = persistRecent ? await getCurrentUserToken(true) : '';
  const searchParams = new URLSearchParams({
    q: query,
    page: `${page}`,
    limit: `${limit}`,
    persistRecent: persistRecent ? 'true' : 'false',
  });

  console.log('[search][frontend] Requesting search results.', {
    query,
    page,
    limit,
    persistRecent,
  });

  const response = await fetch(`${API_BASE_URL}/search?${searchParams.toString()}`, {
    method: 'GET',
    headers: getJsonHeaders(token),
  });

  const payload = await parseJsonResponse<SearchResponse & SearchApiErrorPayload>(response);
  assertSuccessfulResponse(response, payload, 'Unable to load search results right now.');

  if (!payload) {
    throw new Error('Search response was empty.');
  }

  console.log('[search][frontend] Search API response received.', {
    query,
    usersCount: Array.isArray(payload.users) ? payload.users.length : 0,
    postsCount: Array.isArray(payload.posts) ? payload.posts.length : 0,
    tagsCount: Array.isArray(payload.tags) ? payload.tags.length : 0,
    pagination: payload.pagination,
  });

  return payload;
};

export const getRecentSearches = async () => {
  const token = await getCurrentUserToken(true);
  const response = await fetch(`${API_BASE_URL}/search/recent`, {
    method: 'GET',
    headers: getJsonHeaders(token),
  });

  const payload = await parseJsonResponse<RecentSearchesResponse>(response);
  assertSuccessfulResponse(response, payload, 'Unable to load recent searches right now.');

  console.log('[search][frontend] Recent searches response received.', {
    count: Array.isArray(payload?.recentSearches) ? payload.recentSearches.length : 0,
  });

  return Array.isArray(payload?.recentSearches) ? payload.recentSearches : [];
};

export const clearRecentSearches = async () => {
  const token = await getCurrentUserToken(true);
  const response = await fetch(`${API_BASE_URL}/search/recent`, {
    method: 'DELETE',
    headers: getJsonHeaders(token),
  });

  const payload = await parseJsonResponse<ClearRecentSearchesResponse>(response);
  assertSuccessfulResponse(response, payload, 'Unable to clear recent searches right now.');

  console.log('[search][frontend] Recent searches cleared.', {
    deletedCount: payload?.deletedCount || 0,
  });

  return {
    deletedCount: payload?.deletedCount || 0,
  };
};

export const getTrendingSearches = async (limit = 10) => {
  const searchParams = new URLSearchParams({
    limit: `${limit}`,
  });

  const response = await fetch(`${API_BASE_URL}/search/trending?${searchParams.toString()}`, {
    method: 'GET',
    headers: getJsonHeaders(),
  });

  const payload = await parseJsonResponse<TrendingSearchesResponse>(response);
  assertSuccessfulResponse(response, payload, 'Unable to load trending searches right now.');

  console.log('[search][frontend] Trending searches response received.', {
    count: Array.isArray(payload?.trendingSearches) ? payload.trendingSearches.length : 0,
  });

  return Array.isArray(payload?.trendingSearches) ? payload.trendingSearches : [];
};
