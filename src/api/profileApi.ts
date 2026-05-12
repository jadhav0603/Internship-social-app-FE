import {type BackendUser} from '../services/backendAuth';
import {fetchApiWithFallback, markNonRetryable} from './apiClient';

type ProfileResponse = {
  success: boolean;
  message?: string;
  data?: BackendUser;
};

const readJsonResponse = async <T>(
  response: Response,
  fallbackMessage: string,
): Promise<T> => {
  const rawBody = await response.text();

  try {
    return JSON.parse(rawBody) as T;
  } catch {
    const trimmedBody = rawBody.trim();

    if (trimmedBody.startsWith('<')) {
      throw new Error(fallbackMessage);
    }

    throw new Error(trimmedBody || fallbackMessage);
  }
};

const requestProfile = async (
  token: string,
  method: 'GET' | 'PUT',
  body?: {
    displayName?: string;
    bio?: string;
    photoURL?: string;
    profileImage?: string;
    coverImg?: string;
  },
  path: string = '/profile/me',
): Promise<BackendUser> => {
  const response = await fetchApiWithFallback(path, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const payload = await readJsonResponse<ProfileResponse>(
    response,
    'The profile endpoint returned an unexpected response. Check backend availability.',
  );

  if (!response.ok || !payload.success || !payload.data) {
    throw markNonRetryable(new Error(payload.message || 'Unable to load profile.'));
  }

  return payload.data;
};

export const profileApi = {
  getMyProfile: (token: string) => requestProfile(token, 'GET'),
  getUserProfile: (token: string, identifier: string) =>
    requestProfile(token, 'GET', undefined, `/profile/users/${encodeURIComponent(identifier)}`),
  updateMyProfile: (
    token: string,
    body: {
      displayName?: string;
      bio?: string;
      photoURL?: string;
      profileImage?: string;
      coverImg?: string;
    },
  ) => requestProfile(token, 'PUT', body),
};
