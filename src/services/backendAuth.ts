import {API_BASE_URL} from '../config/api';

export type BackendUser = {
  id: string;
  firebaseUid: string;
  email: string;
  displayName: string;
  photoURL: string;
  fcmToken: string;
  provider: string;
  emailVerified: boolean;
  lastLoginAt: string;
  createdAt: string;
  updatedAt: string;
};

type BackendAuthResponse = {
  success: boolean;
  message?: string;
  data?: BackendUser;
};

const callBackendAuth = async (
  path: string,
  token: string,
  method: 'GET' | 'POST' | 'PUT',
  body?: Record<string, string | undefined>,
): Promise<BackendUser> => {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const payload = (await response.json()) as BackendAuthResponse;

  if (!response.ok || !payload.success || !payload.data) {
    throw new Error(payload.message || 'Backend authentication failed.');
  }

  return payload.data;
};

export const syncUserWithBackend = (token: string) =>
  callBackendAuth('/auth/sync', token, 'POST');

export const getBackendUserProfile = (token: string) =>
  callBackendAuth('/auth/me', token, 'GET');

export const syncUserWithBackendAndProfile = (
  token: string,
  body: {displayName?: string; fcmToken?: string},
) => callBackendAuth('/auth/sync', token, 'POST', body);

export const syncUserWithBackendAndFcmToken = (token: string, fcmToken: string) =>
  callBackendAuth('/auth/sync', token, 'POST', {fcmToken});

export const updateBackendFcmToken = (token: string, fcmToken: string) =>
  callBackendAuth('/auth/device-token', token, 'PUT', {fcmToken});
