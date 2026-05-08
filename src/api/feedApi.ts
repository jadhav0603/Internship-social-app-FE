// ─────────────────────────────────────────────
//  Feed API (Axios + React Query ready)
// ─────────────────────────────────────────────
import axios from 'axios';
import { getAuth } from '@react-native-firebase/auth';
import { Post } from '../types';
import { MOCK_STORIES } from '../data/mockData';
import { API_BASE_URL } from '../config/api';
import { POSTS_PER_PAGE } from '../global/constants';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15_000,
  headers: { 'Content-Type': 'application/json' },
});

// Attach auth token automatically
apiClient.interceptors.request.use(async (config) => {
  try {
    const auth = getAuth();
    const user = auth.currentUser;
    if (user) {
      const token = await user.getIdToken(true);
      config.headers.Authorization = `Bearer ${token}`;
    }
  } catch {
    // Ignore token errors
  }
  return config;
});

// ── Feed endpoints ─────────────────────────────

export interface FeedResponse {
  posts: Post[];
  nextCursor: string | null;
}

export const feedApi = {
  /**
   * Fetch paginated posts from backend
   */
  getPosts: async (cursor: string | null = null, limit: number = POSTS_PER_PAGE): Promise<FeedResponse> => {
    const { data } = await apiClient.get('/posts/feed', { params: { cursor, limit } });
    return data.data;
  },

  getStories: async () => {
    try {
      const { data } = await apiClient.get('/stories');
      return data.data;
    } catch {
      await new Promise<void>((resolve) => setTimeout(resolve, 300));
      return MOCK_STORIES;
    }
  },

  likePost:     (postId: string) => apiClient.post(`/posts/${postId}/like`).catch(() => null),
  unlikePost:   (postId: string) => apiClient.delete(`/posts/${postId}/like`).catch(() => null),
  bookmarkPost: (postId: string) => apiClient.post(`/posts/${postId}/bookmark`).catch(() => null),
};
