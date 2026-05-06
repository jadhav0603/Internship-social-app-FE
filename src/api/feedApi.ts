// ─────────────────────────────────────────────
//  Feed API (Axios + React Query ready)
// ─────────────────────────────────────────────
import axios from 'axios';
import { Post } from '../types';
import { MOCK_POSTS, MOCK_STORIES } from '../data/mockData';
import { API_BASE_URL, POSTS_PER_PAGE } from '../global/constants';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10_000,
  headers: { 'Content-Type': 'application/json' },
});

// Attach auth token
apiClient.interceptors.request.use((config) => {
  // TODO: inject token from auth store
  return config;
});

// ── Feed endpoints ─────────────────────────────

export const feedApi = {
  /**
   * Fetch paginated posts — falls back to mock data in dev
   */
  getPosts: async (page: number = 1): Promise<Post[]> => {
    try {
      const { data } = await apiClient.get('/feed', { params: { page, limit: POSTS_PER_PAGE } });
      return data.data;
    } catch {
      // Return mock data when API is unavailable
      await new Promise<void>((resolve) => setTimeout(resolve, 600)); // simulate latency
      const start = (page - 1) * POSTS_PER_PAGE;
      return MOCK_POSTS.slice(start, start + POSTS_PER_PAGE);
    }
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
