import { NativeModules } from 'react-native';

const API_PORT = '5000';
const FALLBACK_LAN_HOST = '192.168.1.86';

const getMetroHost = () => {
  const scriptURL = NativeModules.SourceCode?.scriptURL;
  const host = scriptURL?.match(/\/\/([^/:]+)(?::\d+)?\//)?.[1];

  if (!host) {
    return null;
  }

  return host;
};

const getApiHost = () => {
  const metroHost = getMetroHost();

  if (metroHost) {
    return metroHost;
  }

  return FALLBACK_LAN_HOST;
};

export const API_BASE_URL = `http://${getApiHost()}:${API_PORT}/api`;

export const REELS_API_BASE_URLS = Array.from(
  new Set([
    `http://localhost:${API_PORT}/api`,
    API_BASE_URL,
    `http://${FALLBACK_LAN_HOST}:${API_PORT}/api`,
  ]),
);
