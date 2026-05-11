import {API_BASE_URL} from '../config/api';
import {profileApi} from '../api/profileApi';
import {type BackendUser} from './backendAuth';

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

export const updateMyProfile = (
  token: string,
  body: {displayName?: string; bio?: string; photoURL?: string; profileImage?: string},
) => profileApi.updateMyProfile(token, body);

export const getMyProfile = (token: string) => profileApi.getMyProfile(token);

export const getProfileById = (token: string, userId: string) =>
  profileApi.getProfileById(token, userId);

export const getCachedProfile = () => cachedProfile;

export const setCachedProfile = (profile: BackendUser | null) => {
  cachedProfile = profile;
};

export const uploadProfilePhoto = (
  token: string,
  file: {uri: string; type: string; name: string},
) => uploadProfilePhotoApi(token, file);
