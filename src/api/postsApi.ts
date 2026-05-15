import {type Post} from '../types';
import {fetchApiWithFallback, markNonRetryable} from './apiClient';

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

type SoftDeletePostResponse = {
  success: boolean;
  message?: string;
  data?: {
    id: string;
    isActive: boolean;
  };
};

type SinglePostResponse = {
  success: boolean;
  message?: string;
  code?: string;
  data?: Post;
};

export type PostFeedQueryParams = {
  authorId?: string;
  cursor?: string | null;
  limit?: number;
  location?: string;
  postId?: string;
  tag?: string;
};

const buildPostsQueryString = (params: PostFeedQueryParams = {}): string => {
  const searchParams = new URLSearchParams();

  if (params.authorId) searchParams.set('authorId', params.authorId);
  if (params.cursor) searchParams.set('cursor', params.cursor);
  if (typeof params.limit === 'number') searchParams.set('limit', String(params.limit));
  if (params.location) searchParams.set('location', params.location);
  if (params.postId) searchParams.set('postId', params.postId);
  if (params.tag) searchParams.set('tag', params.tag);

  return searchParams.toString();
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
    const response = await fetchApiWithFallback('/posts/me', {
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
      throw markNonRetryable(new Error(payload.message || 'Unable to load posts.'));
    }

    return payload.data;
  },
  getUserPosts: async (token: string, identifier: string): Promise<Post[]> => {
    const response = await fetchApiWithFallback(`/posts?authorId=${encodeURIComponent(identifier)}`, {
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
      throw markNonRetryable(new Error(payload.message || 'Unable to load posts.'));
    }

    return Array.isArray(payload.data)
      ? payload.data
      : (payload.data as unknown as {posts?: Post[]}).posts || [];
  },
  getPostsFeed: async (
    token: string,
    params: PostFeedQueryParams = {},
  ): Promise<{posts: Post[]; nextCursor: string | null}> => {
    const query = buildPostsQueryString(params);
    const response = await fetchApiWithFallback(`/posts${query ? `?${query}` : ''}`, {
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
  getPostsCollection: async (
    token: string,
    params: PostFeedQueryParams = {},
  ): Promise<{posts: Post[]; nextCursor: string | null}> => {
    const searchParams = new URLSearchParams();

    if (params.authorId) searchParams.set('authorId', params.authorId);
    if (params.cursor) searchParams.set('cursor', params.cursor);
    if (typeof params.limit === 'number') searchParams.set('limit', String(params.limit));
    if (params.location) searchParams.set('location', params.location);
    if (params.postId) searchParams.set('postId', params.postId);
    if (params.tag) searchParams.set('tag', params.tag);

    const query = searchParams.toString();
    const hasListingFilters = Boolean(
      params.authorId || params.location || params.postId || params.tag,
    );
    const response = await fetchApiWithFallback(`${hasListingFilters ? '/posts' : '/posts'}${query ? `?${query}` : ''}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    const payload = await readJsonResponse<PostFeedResponse>(
      response,
      'The posts endpoint returned an unexpected response. Check backend availability.',
    );

    if (!response.ok || !payload.success || !payload.data) {
      throw markNonRetryable(new Error(payload.message || 'Unable to load posts.'));
    }

    return {
      posts: payload.data.posts || [],
      nextCursor: payload.data.nextCursor || null,
    };
  },
  softDeletePost: async (
    token: string,
    postId: string,
  ): Promise<{id: string; isActive: boolean}> => {
    const response = await fetchApiWithFallback(`/posts/${encodeURIComponent(postId)}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    const payload = await readJsonResponse<SoftDeletePostResponse>(
      response,
      'The delete post endpoint returned an unexpected response. Check backend availability.',
    );

    if (!response.ok || !payload.success || !payload.data) {
      throw new Error(payload.message || 'Unable to delete post.');
    }

    return payload.data;
  },
  getSharedPost: async (token: string, postId: string): Promise<Post> => {
    const normalizedPostId = postId.trim();
    const response = await fetchApiWithFallback(
      `/posts/shared/${encodeURIComponent(normalizedPostId)}`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      },
    );

    const payload = await readJsonResponse<SinglePostResponse>(
      response,
      'The shared post endpoint returned an unexpected response. Check backend availability.',
    );

    if (!response.ok || !payload.success || !payload.data) {
      throw markNonRetryable(
        new Error(payload.message || 'Unable to open shared post.'),
      );
    }

    return payload.data;
  },
};
