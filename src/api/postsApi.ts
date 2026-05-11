import {API_BASE_URL} from '../config/api';
import {type Post} from '../types';

type PostsResponse = {
  success: boolean;
  message?: string;
  data?: Post[];
};

const readJsonResponse = async <T>(
  response: Response,
  fallbackMessage: string,
): Promise<T> => {
  const rawBody = await response.text();

  try {
    return JSON.parse(rawBody) as T;
  } catch {
    const trimmedBody = rawBody.trim();

    if (trimmedBody.startsWith('<')) {
      throw new Error(fallbackMessage);
    }

    throw new Error(trimmedBody || fallbackMessage);
  }
};

export const postsApi = {
  getMyPosts: async (token: string): Promise<Post[]> => {
    const response = await fetch(`${API_BASE_URL}/posts/me`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    const payload = await readJsonResponse<PostsResponse>(
      response,
      'The posts endpoint returned an unexpected response. Check backend availability.',
    );

    if (!response.ok || !payload.success || !payload.data) {
      throw new Error(payload.message || 'Unable to load posts.');
    }

    return payload.data;
  },
  getUserPosts: async (token: string, identifier: string): Promise<Post[]> => {
    const response = await fetch(`${API_BASE_URL}/posts/user/${encodeURIComponent(identifier)}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    const payload = await readJsonResponse<PostsResponse>(
      response,
      'The posts endpoint returned an unexpected response. Check backend availability.',
    );

    if (!response.ok || !payload.success || !payload.data) {
      throw new Error(payload.message || 'Unable to load posts.');
    }

    return payload.data;
  },
};
