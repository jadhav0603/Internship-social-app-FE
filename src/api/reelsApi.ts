import axios, { AxiosError } from 'axios';
import { REELS_API_BASE_URLS } from '../config/api';
import auth from '@react-native-firebase/auth';

const createApiClient = (baseURL: string) => axios.create({
  baseURL,
  timeout: 20000, // increased from 10s to 20s
  headers: { 'Content-Type': 'application/json' },
});

const apiClients = REELS_API_BASE_URLS.map(createApiClient);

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

  for (const apiClient of apiClients) {
    try {
      return await request(apiClient);
    } catch (error: any) {
      lastError = error;

      if (!error?.message?.startsWith('Network Error')) {
        throw error;
      }
    }
  }

  throw lastError;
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
      apiClient.post(`/reels/${id}/like`),
    );
    return data;
  },

  commentOnReel: async (id: string, text: string) => {
    const { data } = await requestWithFallback((apiClient) =>
      apiClient.post(`/reels/${id}/comment`, { text }),
    );
    return data;
  },

  shareReel: async (id: string) => {
    const { data } = await requestWithFallback((apiClient) =>
      apiClient.post(`/reels/${id}/share`),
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
};
