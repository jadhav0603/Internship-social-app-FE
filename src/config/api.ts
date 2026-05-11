import { Platform } from 'react-native';
import { BACKEND_BASE_URL } from '@env';

const fallbackServerBaseUrl =
  Platform.OS === 'android' ? 'http://10.0.2.2:5000' : 'http://localhost:5000';

const normalizedEnvBaseUrl = BACKEND_BASE_URL?.trim().replace(/\/+$/, '');

export const SERVER_BASE_URL = normalizedEnvBaseUrl || fallbackServerBaseUrl;
export const API_BASE_URL = `${SERVER_BASE_URL}/api`;
export const SOCKET_BASE_URL = SERVER_BASE_URL;
export const REELS_API_BASE_URLS = Array.from(
  new Set([
    API_BASE_URL,
    `${fallbackServerBaseUrl}/api`,
  ]),
);
