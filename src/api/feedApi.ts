import auth from '@react-native-firebase/auth';
import {Post} from '../types';
import {MOCK_STORIES} from '../data/mockData';
import {getApiBaseUrlCandidates} from '../config/api';
import {POSTS_PER_PAGE} from '../global/constants';
import {fetchApiWithFallback, markNonRetryable} from './apiClient';

type BackendResponse<TData> = {
  success: boolean;
  message?: string;
  data?: TData;
};

type RetryableError = Error & {nonRetryable?: boolean};

let cachedWorkingFeedApiBaseUrl: string | null = null;

const toUniqueList = (values: string[]): string[] => Array.from(new Set(values.filter(Boolean)));

const buildApiBaseUrlCandidates = (): string[] => {
  return toUniqueList([
    cachedWorkingFeedApiBaseUrl || '',
    ...getApiBaseUrlCandidates(),
  ]);
};

const readJsonPayload = async <TData>(response: Response): Promise<BackendResponse<TData>> => {
  const raw = await response.text();
  try {
    return JSON.parse(raw) as BackendResponse<TData>;
  } catch {
    const snippet = raw.trim().slice(0, 120);
    throw new Error(snippet || 'Unexpected response from feed service.');
  }
};

const getAuthToken = async (): Promise<string> => {
  const token = await auth().currentUser?.getIdToken();
  if (!token) {
    throw new Error('User is not authenticated.');
  }
  return token;
};

const callFeedApi = async <TData>(
  path: string,
  method: 'GET' | 'POST' | 'DELETE',
): Promise<TData> => {
  const token = await getAuthToken();
  const baseUrlCandidates = buildApiBaseUrlCandidates();
  let lastNetworkError: unknown = null;

  for (const baseUrl of baseUrlCandidates) {
    try {
      const response = await fetchApiWithFallback(path, {
        baseUrls: [baseUrl],
        method,
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      const payload = await readJsonPayload<TData>(response);

      if (!response.ok || !payload.success || payload.data === undefined) {
        const requestError = new Error(
          payload.message || `Feed request failed (${response.status}).`,
        ) as RetryableError;

        throw markNonRetryable(requestError);
      }

      cachedWorkingFeedApiBaseUrl = baseUrl;
      return payload.data;
    } catch (networkOrParseError: unknown) {
      if (
        networkOrParseError instanceof Error &&
        (networkOrParseError as RetryableError).nonRetryable
      ) {
        throw networkOrParseError;
      }

      lastNetworkError = networkOrParseError;
      if (__DEV__) {
        const detail =
          networkOrParseError instanceof Error
            ? networkOrParseError.message
            : String(networkOrParseError);
        console.warn(`[Feed API] request failed for ${method} ${baseUrl}${path}: ${detail}`);
      }
    }
  }

  const detail = lastNetworkError instanceof Error ? lastNetworkError.message : 'Network request failed.';
  throw new Error(`Could not reach feed service. ${detail}`);
};

export interface FeedResponse {
  posts: Post[];
  nextCursor: string | null;
}

const buildFeedQuery = (cursor: string | null, limit: number) => {
  const params = new URLSearchParams();
  params.set('limit', String(limit));
  if (cursor) {
    params.set('cursor', cursor);
  }
  return params.toString();
};

export const feedApi = {
  getPosts: async (cursor: string | null = null, limit: number = POSTS_PER_PAGE): Promise<FeedResponse> => {
    const query = buildFeedQuery(cursor, limit);
    return callFeedApi<FeedResponse>(`/posts/feed?${query}`, 'GET');
  },

  getStories: async () => {
    try {
      return await callFeedApi('/stories', 'GET');
    } catch {
      await new Promise<void>((resolve) => setTimeout(resolve, 300));
      return MOCK_STORIES;
    }
  },

  likePost: (postId: string) => callFeedApi(`/posts/${postId}/like`, 'POST').catch(() => null),
  unlikePost: (postId: string) => callFeedApi(`/posts/${postId}/like`, 'POST').catch(() => null),
  bookmarkPost: (postId: string) => callFeedApi(`/posts/${postId}/save`, 'POST').catch(() => null),
};
