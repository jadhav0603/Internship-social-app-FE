import axios, { AxiosError } from 'axios';
import { Platform } from 'react-native';
import { REELS_API_BASE_URLS } from '../config/api';
import auth from '@react-native-firebase/auth';

const REELS_REQUEST_TIMEOUT_MS = 3500;
const USB_REVERSE_REELS_API_BASE_URL =
  Platform.OS === 'android' ? 'http://localhost:5000/api' : '';
const safeReelsBaseUrls = Array.isArray(REELS_API_BASE_URLS)
  ? Array.from(new Set([USB_REVERSE_REELS_API_BASE_URL, ...REELS_API_BASE_URLS])).filter(Boolean)
  : [];

const createApiClient = (baseURL: string) => axios.create({
  baseURL,
  timeout: REELS_REQUEST_TIMEOUT_MS,
  headers: { 'Content-Type': 'application/json' },
});

const apiClients = safeReelsBaseUrls.map(createApiClient);

const isRetryableReelsError = (error: any) => {
  const message = error?.message || '';
  return (
    message.startsWith('Network Error') ||
    message.includes('timed out') ||
    message.includes('Unable to reach')
  );
};

// Request interceptor: attach Firebase token
apiClients.forEach((apiClient) => {
  apiClient.interceptors.request.use(
    async (config) => {
      try {
        const user = auth().currentUser;
        if (user) {
          const token = await user.getIdToken(false); // false = don't force refresh every time
          config.headers.Authorization = `Bearer ${token}`;
        }
      } catch (err) {
        console.warn('[reelsApi] Could not get Firebase token:', err);
      }
      return config;
    },
    (error) => Promise.reject(error),
  );
});

// Response interceptor: normalize errors
apiClients.forEach((apiClient) => {
  apiClient.interceptors.response.use(
    (response) => response,
    (error: AxiosError) => {
      if (error.code === 'ECONNABORTED') {
        return Promise.reject(new Error('Request timed out. Please check your connection.'));
      }
      if (!error.response) {
        return Promise.reject(
          new Error('Network Error: Unable to reach server. Check your Wi-Fi and backend IP.'),
        );
      }
      const msg =
        (error.response.data as any)?.message ||
        `Server error ${error.response.status}`;
      return Promise.reject(new Error(msg));
    },
  );
});

const requestWithFallback = async <T>(
  request: (apiClient: ReturnType<typeof createApiClient>) => Promise<T>,
) => {
  let lastError: unknown;

  if (apiClients.length === 0) {
    throw new Error('Reels server URL is missing. Check BACKEND_BASE_URL.');
  }

  for (const apiClient of apiClients) {
    try {
      return await request(apiClient);
    } catch (error: any) {
      lastError = error;

      if (!isRetryableReelsError(error)) {
        throw error;
      }
    }
  }

  throw lastError || new Error('Unable to reach reels server.');
};

export const reelsApi = {
  getFeed: async (page: number = 1, limit: number = 10) => {
    const { data } = await requestWithFallback((apiClient) =>
      apiClient.get('/reels/feed', { params: { page, limit } }),
    );
    return data;
  },

  uploadReel: async (reelData: any) => {
    const { data } = await requestWithFallback((apiClient) =>
      apiClient.post('/reels/upload', reelData),
    );
    return data;
  },

  likeReel: async (id: string) => {
    const { data } = await requestWithFallback((apiClient) =>
      apiClient.post('/likes', { targetType: 'post', targetId: id }),
    );
    return data;
  },

  unlikeReel: async (id: string) => {
    const { data } = await requestWithFallback((apiClient) =>
      apiClient.delete('/likes', { data: { targetType: 'post', targetId: id } }),
    );
    return data;
  },

  getReelLikes: async (id: string) => {
    const { data } = await requestWithFallback((apiClient) =>
      apiClient.get(`/posts/${id}/likes`, { params: { page: 1, limit: 20 } }),
    );
    return data;
  },

  commentOnReel: async (id: string, text: string) => {
    const { data } = await requestWithFallback((apiClient) =>
      apiClient.post(`/posts/${id}/comments`, { text }),
    );
    return data;
  },

  getReelComments: async (id: string) => {
    const { data } = await requestWithFallback((apiClient) =>
      apiClient.get(`/posts/${id}/comments`, { params: { page: 1, limit: 50, sort: 'latest' } }),
    );
    return data;
  },

  replyToComment: async (commentId: string, text: string) => {
    const { data } = await requestWithFallback((apiClient) =>
      apiClient.post(`/comments/${commentId}/replies`, { text }),
    );
    return data;
  },

  getCommentReplies: async (commentId: string) => {
    const { data } = await requestWithFallback((apiClient) =>
      apiClient.get(`/comments/${commentId}/replies`, { params: { page: 1, limit: 25, sort: 'oldest' } }),
    );
    return data;
  },

  shareReel: async (id: string, userIds?: string[]) => {
    const { data } = await requestWithFallback((apiClient) =>
      apiClient.post(`/reels/${id}/share`, { userIds }),
    );
    return data;
  },

  getShareUsers: async () => {
    const { data } = await requestWithFallback((apiClient) =>
      apiClient.get('/friends/list-friends', { params: { page: 1, limit: 20 } }),
    );

    if (Array.isArray(data?.data?.items) && data.data.items.length > 0) {
      return data.data.items;
    }

    const suggestions = await requestWithFallback((apiClient) =>
      apiClient.get('/friends/suggestions', { params: { page: 1, limit: 20 } }),
    );

    return suggestions.data?.data?.items || [];
  },

  followUser: async (followingId: string) => {
    const { data } = await requestWithFallback((apiClient) =>
      apiClient.post('/reels/follow', { followingId }),
    );
    return data;
  },

  bookmarkReel: async (id: string) => {
    const { data } = await requestWithFallback((apiClient) =>
      apiClient.post(`/reels/${id}/bookmark`),
    );
    return data;
  },

  unbookmarkReel: async (id: string) => {
    const { data } = await requestWithFallback((apiClient) =>
      apiClient.delete(`/reels/${id}/bookmark`),
    );
    return data;
  },
};
