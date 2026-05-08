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

export const SOCKET_BASE_URL = SERVER_BASE_URL;
