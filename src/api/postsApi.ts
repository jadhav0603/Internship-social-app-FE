import {API_BASE_URL} from '../config/api';
import {type Post} from '../types';

type PostsResponse = {
  success: boolean;
  message?: string;
  data?: Post[];
};

type PostFeedResponse = {
  success: boolean;
  message?: string;
  data?: {
    posts?: Post[];
    nextCursor?: string | null;
  };
};

export type PostFeedQueryParams = {
  authorId?: string;
  cursor?: string | null;
  limit?: number;
  location?: string;
  postId?: string;
  tag?: string;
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
  getPostsFeed: async (
    token: string,
    params: PostFeedQueryParams,
  ): Promise<{posts: Post[]; nextCursor: string | null}> => {
    const searchParams = new URLSearchParams();

    if (params.authorId) {
      searchParams.append('authorId', params.authorId);
    }

    if (params.cursor) {
      searchParams.append('cursor', params.cursor);
    }

    if (typeof params.limit === 'number') {
      searchParams.append('limit', `${params.limit}`);
    }

    if (params.location) {
      searchParams.append('location', params.location);
    }

    if (params.postId) {
      searchParams.append('postId', params.postId);
    }

    if (params.tag) {
      searchParams.append('tag', params.tag);
    }

    const endpoint = searchParams.toString()
      ? `${API_BASE_URL}/posts?${searchParams.toString()}`
      : `${API_BASE_URL}/posts`;
    const response = await fetch(endpoint, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    const payload = await readJsonResponse<PostFeedResponse>(
      response,
      'The posts listing endpoint returned an unexpected response. Check backend availability.',
    );

    if (!response.ok || !payload.success || !payload.data) {
      throw new Error(payload.message || 'Unable to load posts.');
    }

    return {
      posts: Array.isArray(payload.data.posts) ? payload.data.posts : [],
      nextCursor:
        typeof payload.data.nextCursor === 'string' || payload.data.nextCursor === null
          ? payload.data.nextCursor
          : null,
    };
  },
};
