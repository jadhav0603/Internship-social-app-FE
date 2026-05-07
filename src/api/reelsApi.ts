import axios, { AxiosError } from 'axios';
import { API_BASE_URL } from '../config/api';
import auth from '@react-native-firebase/auth';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000, // increased from 10s to 20s
  headers: { 'Content-Type': 'application/json' },
});

// Request interceptor: attach Firebase token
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

// Response interceptor: normalize errors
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

export const reelsApi = {
  getFeed: async (page: number = 1, limit: number = 10) => {
    const { data } = await apiClient.get('/reels/feed', { params: { page, limit } });
    return data;
  },

  uploadReel: async (reelData: any) => {
    const { data } = await apiClient.post('/reels/upload', reelData);
    return data;
  },

  likeReel: async (id: string) => {
    const { data } = await apiClient.post(`/reels/${id}/like`);
    return data;
  },

  commentOnReel: async (id: string, text: string) => {
    const { data } = await apiClient.post(`/reels/${id}/comment`, { text });
    return data;
  },

  shareReel: async (id: string) => {
    const { data } = await apiClient.post(`/reels/${id}/share`);
    return data;
  },

  followUser: async (followingId: string) => {
    const { data } = await apiClient.post('/reels/follow', { followingId });
    return data;
  },
};
