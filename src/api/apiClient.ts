import axios, {AxiosError, AxiosInstance} from 'axios';
import {getApiBaseUrlCandidates} from '../config/api';

export const API_REQUEST_TIMEOUT_MS = 8_000;
export const API_UPLOAD_TIMEOUT_MS = 30_000;

type ApiFetchOptions = RequestInit & {
  baseUrls?: string[];
  timeoutMs?: number;
};

type RetryableError = Error & {
  nonRetryable?: boolean;
};

let cachedWorkingApiBaseUrl: string | null = null;

const toUniqueList = (values: string[]): string[] =>
  Array.from(new Set(values.map(value => value.trim()).filter(Boolean)));

const isAbortError = (error: unknown) =>
  error instanceof Error && (error.name === 'AbortError' || error.message.includes('timed out'));

const isRetryableNetworkError = (error: unknown) => {
  if (!(error instanceof Error)) {
    return true;
  }

  const retryableError = error as RetryableError;
  if (retryableError.nonRetryable) {
    return false;
  }

  return (
    isAbortError(error) ||
    error.message.includes('Network request failed') ||
    error.message.includes('Network Error') ||
    error.message.includes('Unable to reach') ||
    error.message.includes('Could not reach')
  );
};

export const markNonRetryable = <TError extends Error>(error: TError): TError => {
  (error as RetryableError).nonRetryable = true;
  return error;
};

export const getFallbackApiBaseUrls = (preferredBaseUrl?: string | null): string[] =>
  toUniqueList([
    preferredBaseUrl || '',
    cachedWorkingApiBaseUrl || '',
    ...getApiBaseUrlCandidates(),
  ]);

export const fetchWithTimeout = async (
  url: string,
  options: RequestInit = {},
  timeoutMs: number = API_REQUEST_TIMEOUT_MS,
): Promise<Response> => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(url, {
      ...options,
      signal: options.signal || controller.signal,
    });
  } catch (error) {
    if (isAbortError(error)) {
      throw new Error('Request timed out. Please check your connection.');
    }

    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
};

export const fetchApiWithFallback = async (
  path: string,
  options: ApiFetchOptions = {},
): Promise<Response> => {
  const baseUrls = options.baseUrls?.length
    ? toUniqueList(options.baseUrls)
    : getFallbackApiBaseUrls();
  const timeoutMs = options.timeoutMs || API_REQUEST_TIMEOUT_MS;
  let lastError: unknown = null;

  if (baseUrls.length === 0) {
    throw new Error('Backend URL is missing. Check BACKEND_BASE_URL.');
  }

  const fetchOptions: RequestInit = {...options};
  delete (fetchOptions as ApiFetchOptions).baseUrls;
  delete (fetchOptions as ApiFetchOptions).timeoutMs;

  for (const baseUrl of baseUrls) {
    try {
      const response = await fetchWithTimeout(`${baseUrl}${path}`, fetchOptions, timeoutMs);
      cachedWorkingApiBaseUrl = baseUrl;
      return response;
    } catch (error) {
      lastError = error;

      if (!isRetryableNetworkError(error)) {
        throw error;
      }

      if (__DEV__) {
        const detail = error instanceof Error ? error.message : String(error);
        console.warn(`[API] request failed for ${baseUrl}${path}: ${detail}`);
      }
    }
  }

  const detail = lastError instanceof Error ? lastError.message : 'Network request failed.';
  throw new Error(`Could not reach backend service. ${detail}`);
};

const normalizeAxiosError = (error: AxiosError) => {
  if (error.code === 'ECONNABORTED') {
    return new Error('Request timed out. Please check your connection.');
  }

  if (!error.response) {
    return new Error('Network Error: Unable to reach server. Check your Wi-Fi and backend IP.');
  }

  const message =
    (error.response.data as {message?: string} | undefined)?.message ||
    `Server error ${error.response.status}`;
  const requestError = new Error(message) as RetryableError;
  requestError.nonRetryable = true;
  return requestError;
};

export const createApiAxiosClients = (
  attachAuthToken?: (client: AxiosInstance) => void,
): AxiosInstance[] => {
  const clients = getFallbackApiBaseUrls().map(baseURL => {
    const client = axios.create({
      baseURL,
      timeout: API_REQUEST_TIMEOUT_MS,
      headers: {'Content-Type': 'application/json'},
    });

    attachAuthToken?.(client);

    client.interceptors.response.use(
      response => response,
      error => Promise.reject(axios.isAxiosError(error) ? normalizeAxiosError(error) : error),
    );

    return client;
  });

  return clients;
};

export const requestWithAxiosFallback = async <T>(
  clients: AxiosInstance[],
  request: (client: AxiosInstance) => Promise<T>,
) => {
  let lastError: unknown;

  if (clients.length === 0) {
    throw new Error('Backend URL is missing. Check BACKEND_BASE_URL.');
  }

  const orderedClients = cachedWorkingApiBaseUrl
    ? [
        ...clients.filter(client => client.defaults.baseURL === cachedWorkingApiBaseUrl),
        ...clients.filter(client => client.defaults.baseURL !== cachedWorkingApiBaseUrl),
      ]
    : clients;

  for (const client of orderedClients) {
    try {
      const response = await request(client);
      cachedWorkingApiBaseUrl = client.defaults.baseURL || cachedWorkingApiBaseUrl;
      return response;
    } catch (error) {
      lastError = error;

      if (!isRetryableNetworkError(error)) {
        throw error;
      }
    }
  }

  throw lastError || new Error('Unable to reach backend server.');
};
