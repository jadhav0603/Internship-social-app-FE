import auth from '@react-native-firebase/auth';
import {NativeModules} from 'react-native';
import {Post} from '../types';
import {MOCK_STORIES} from '../data/mockData';
import {API_BASE_URL} from '../config/api';
import {POSTS_PER_PAGE} from '../global/constants';

type BackendResponse<TData> = {
  success: boolean;
  message?: string;
  data?: TData;
};

type RetryableError = Error & {nonRetryable?: boolean};

let cachedWorkingFeedApiBaseUrl: string | null = null;

const toUniqueList = (values: string[]): string[] => Array.from(new Set(values.filter(Boolean)));

const parseHostFromUrl = (url: string): string | null => {
  const match = url.match(/^[a-zA-Z]+:\/\/([^/:?#]+)/);
  if (!match?.[1]) {
    return null;
  }

  return match[1];
};

const getMetroHostApiBaseUrl = (): string => {
  const sourceCodeModule = (NativeModules as {
    SourceCode?: {
      scriptURL?: string;
      getConstants?: () => {scriptURL?: string};
    };
  }).SourceCode;

  if (!sourceCodeModule) {
    return '';
  }

  const scriptUrl =
    sourceCodeModule.scriptURL ||
    (typeof sourceCodeModule.getConstants === 'function'
      ? sourceCodeModule.getConstants()?.scriptURL
      : '');

  if (!scriptUrl) {
    return '';
  }

  const host = parseHostFromUrl(scriptUrl);
  if (!host || host === 'localhost' || host === '127.0.0.1') {
    return '';
  }

  return `http://${host}:5000/api`;
};

const buildApiBaseUrlCandidates = (): string[] => {
  const configured = API_BASE_URL.replace(/\/+$/, '');
  const metroHost = getMetroHostApiBaseUrl();

  return toUniqueList([
    cachedWorkingFeedApiBaseUrl || '',
    metroHost,
    configured,
    'http://10.0.2.2:5000/api',
    'http://127.0.0.1:5000/api',
    'http://localhost:5000/api',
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
      const response = await fetch(`${baseUrl}${path}`, {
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

        if ([400, 401, 403].includes(response.status)) {
          requestError.nonRetryable = true;
          throw requestError;
        }

        lastNetworkError = requestError;
        continue;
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
  unlikePost: (postId: string) => callFeedApi(`/posts/${postId}/like`, 'DELETE').catch(() => null),
  bookmarkPost: (postId: string) => callFeedApi(`/posts/${postId}/bookmark`, 'POST').catch(() => null),
};
