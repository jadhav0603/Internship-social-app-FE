// @ts-ignore react-native-dotenv is resolved at build time.
import {BACKEND_BASE_URL} from '@env';

const normalizedBackendBaseUrl = BACKEND_BASE_URL?.trim().replace(/\/+$/, '');

const envIncludesApiPath = normalizedBackendBaseUrl?.endsWith('/api');

export const SERVER_BASE_URL =
  envIncludesApiPath
    ? normalizedBackendBaseUrl.slice(0, -4)
    : normalizedBackendBaseUrl;

export const API_BASE_URL =
  envIncludesApiPath
    ? normalizedBackendBaseUrl
    : `${SERVER_BASE_URL}/api`;

export const SERVER_BASE_URL = normalizedEnvBaseUrl || fallbackServerBaseUrl;
export const API_BASE_URL = `${SERVER_BASE_URL}/api`;
export const SOCKET_BASE_URL = SERVER_BASE_URL;
export const REELS_API_BASE_URLS = Array.from(
  new Set([
    API_BASE_URL,
    `${fallbackServerBaseUrl}/api`,
  ]),
);
