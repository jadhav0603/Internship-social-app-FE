import {API_BASE_URL} from '../config/api';
import {type BackendUser} from './backendAuth';

export type ProfileResponse = {
  success: boolean;
  message?: string;
  data?: BackendUser;
};

let cachedProfile: BackendUser | null = null;

type UploadProfilePhotoResponse = {
  mediaUrl?: string;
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

const callProfileApi = async (
  token: string,
  method: 'GET' | 'PUT',
  body?: {displayName?: string; bio?: string; photoURL?: string; profileImage?: string},
): Promise<BackendUser> => {
  const paths = method === 'GET' ? ['/profile/me', '/auth/me'] : ['/profile/me'];
  let lastError: Error | null = null;

  for (const path of paths) {
    try {
      const response = await fetch(`${API_BASE_URL}${path}`, {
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
        throw new Error(payload.message || 'Unable to load profile.');
      }

      return payload.data;
    } catch (error) {
      lastError = error instanceof Error ? error : new Error('Unable to load profile.');
    }
  }

  throw lastError || new Error('Unable to load profile.');
};

const uploadProfilePhotoApi = async (
  token: string,
  file: {uri: string; type: string; name: string},
): Promise<string> => {
  const formData = new FormData();
  formData.append('file', file as any);
  formData.append('uploadType', 'profile_picture');

  const response = await fetch(`${API_BASE_URL}/upload`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    },
    body: formData,
  });

  const payload = await readJsonResponse<
    UploadProfilePhotoResponse & {
      message?: string;
      success?: boolean;
    }
  >(
    response,
    'The profile photo upload endpoint returned an unexpected response. Check API_BASE_URL and backend availability.',
  );

  if (!response.ok || typeof payload.mediaUrl !== 'string' || !payload.mediaUrl) {
    throw new Error(payload.message || 'Unable to upload profile picture.');
  }

  return payload.mediaUrl;
};

export const getMyProfile = (token: string) => callProfileApi(token, 'GET');

export const updateMyProfile = (
  token: string,
  body: {displayName?: string; bio?: string; photoURL?: string; profileImage?: string},
) => callProfileApi(token, 'PUT', body);

export const getCachedProfile = () => cachedProfile;

export const setCachedProfile = (profile: BackendUser | null) => {
  cachedProfile = profile;
};

export const uploadProfilePhoto = (
  token: string,
  file: {uri: string; type: string; name: string},
) => uploadProfilePhotoApi(token, file);
