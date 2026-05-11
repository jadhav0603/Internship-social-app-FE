// @ts-ignore react-native-dotenv is resolved at build time.
import {BACKEND_BASE_URL} from '@env';
import {NativeModules, Platform} from 'react-native';

const API_PATH = '/api';
const DEFAULT_BACKEND_PORT = '5000';

const toUniqueList = (values: string[]): string[] =>
  Array.from(new Set(values.filter(Boolean)));

const normalizeUrl = (url?: string | null): string => {
  const value = String(url || '').trim().replace(/\/+$/, '');
  return value === 'undefined' || value === 'null' ? '' : value;
};

const parseHostFromUrl = (url: string): string | null => {
  const match = url.match(/^[a-zA-Z]+:\/\/([^/:?#]+)/);
  return match?.[1] || null;
};

const replaceHost = (url: string, nextHost: string): string =>
  url.replace(/^([a-zA-Z]+:\/\/)([^/:?#]+)/, `$1${nextHost}`);

const adaptConfiguredLocalhost = (url: string): string => {
  const host = parseHostFromUrl(url);

  if (!host || !__DEV__) {
    return url;
  }

  if (Platform.OS === 'ios' && host === '10.0.2.2') {
    return replaceHost(url, 'localhost');
  }

  if (Platform.OS === 'android' && (host === 'localhost' || host === '127.0.0.1')) {
    return replaceHost(url, '10.0.2.2');
  }

  return url;
};

const getMetroHost = (): string => {
  const sourceCodeModule = (NativeModules as {
    SourceCode?: {
      scriptURL?: string;
      getConstants?: () => {scriptURL?: string};
    };
  }).SourceCode;

  const scriptUrl =
    sourceCodeModule?.scriptURL ||
    (typeof sourceCodeModule?.getConstants === 'function'
      ? sourceCodeModule.getConstants()?.scriptURL
      : '');
  const host = scriptUrl ? parseHostFromUrl(scriptUrl) : null;

  if (!host || host === 'localhost' || host === '127.0.0.1') {
    return '';
  }

  return host;
};

const toServerBaseUrl = (url: string): string =>
  url.endsWith(API_PATH) ? url.slice(0, -API_PATH.length) : url;

const toApiBaseUrl = (serverBaseUrl: string): string =>
  serverBaseUrl.endsWith(API_PATH) ? serverBaseUrl : `${serverBaseUrl}${API_PATH}`;

const configuredBaseUrl = adaptConfiguredLocalhost(normalizeUrl(BACKEND_BASE_URL));
const configuredServerBaseUrl = configuredBaseUrl ? toServerBaseUrl(configuredBaseUrl) : '';
const metroHost = getMetroHost();
const platformLocalServerBaseUrl =
  Platform.OS === 'android'
    ? `http://10.0.2.2:${DEFAULT_BACKEND_PORT}`
    : `http://localhost:${DEFAULT_BACKEND_PORT}`;

export const getServerBaseUrlCandidates = (): string[] =>
  toUniqueList([
    configuredServerBaseUrl,
    metroHost ? `http://${metroHost}:${DEFAULT_BACKEND_PORT}` : '',
    platformLocalServerBaseUrl,
    `http://127.0.0.1:${DEFAULT_BACKEND_PORT}`,
    `http://localhost:${DEFAULT_BACKEND_PORT}`,
    `http://10.0.2.2:${DEFAULT_BACKEND_PORT}`,
  ]);

export const getApiBaseUrlCandidates = (): string[] =>
  getServerBaseUrlCandidates().map(toApiBaseUrl);

export const SERVER_BASE_URL = getServerBaseUrlCandidates()[0] || '';

export const API_BASE_URL = SERVER_BASE_URL ? toApiBaseUrl(SERVER_BASE_URL) : '';

export const SOCKET_BASE_URL = SERVER_BASE_URL;
export const SERVER_BASE_URL = normalizedEnvBaseUrl || fallbackServerBaseUrl;
export const API_BASE_URL = `${SERVER_BASE_URL}/api`;
export const SOCKET_BASE_URL = SERVER_BASE_URL;
export const REELS_API_BASE_URLS = Array.from(
  new Set([
    API_BASE_URL,
    `${fallbackServerBaseUrl}/api`,
  ]),
);
