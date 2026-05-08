import {API_BASE_URL} from '../config/api';

export type BackendUser = {
  id: string;
  firebaseUid: string;
  email: string;
  displayName: string;
  photoURL: string;
  profileImage?: string;
  googlePhotoURL?: string;
  fcmToken: string;
  provider: string;
  emailVerified: boolean;
  lastLoginAt: string;
  bio?: string;
  profileStats?: {
    posts: number;
    friends: number;
  };
  profileHighlights?: Array<{
    id: string;
    title: string;
    image: string;
    color?: string;
  }>;
  profilePosts?: Array<{
    id: string;
    image: string;
    mediaUrl?: string;
    mediaType?: 'image' | 'video';
    thumbnailUrl?: string;
  }>;
  createdAt: string;
  updatedAt: string;
};

export type SignupOtpState = {
  email: string;
  resendAvailableInSeconds: number;
  otpExpiresInSeconds: number;
};

type BackendAuthResponse<T> = {
  success: boolean;
  message?: string;
  data?: T;
  resendAvailableInSeconds?: number;
};

const callBackendAuth = async <TResponse>(
  path: string,
  token: string,
  method: 'GET' | 'POST' | 'PUT',
  body?: Record<string, string | undefined>,
): Promise<TResponse> => {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const payload = (await response.json()) as BackendAuthResponse<TResponse>;

  if (!response.ok || !payload.success || !payload.data) {
    throw new Error(payload.message || 'Backend authentication failed.');
  }

  return payload.data;
};

type PublicApiError = Error & {
  resendAvailableInSeconds?: number;
};

const callPublicAuthEndpoint = async <TResponse>(
  path: string,
  body: Record<string, string | undefined>,
): Promise<TResponse> => {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  const payload = (await response.json()) as BackendAuthResponse<TResponse>;

  if (!response.ok || !payload.success || !payload.data) {
    const error = new Error(payload.message || 'Request failed.') as PublicApiError;

    if (typeof payload.resendAvailableInSeconds === 'number') {
      error.resendAvailableInSeconds = payload.resendAvailableInSeconds;
    }

    throw error;
  }

  return payload.data;
};

export const syncUserWithBackend = (token: string) =>
  callBackendAuth<BackendUser>('/auth/sync', token, 'POST');

export const getBackendUserProfile = (token: string) =>
  callBackendAuth<BackendUser>('/auth/me', token, 'GET');

export const syncUserWithBackendAndProfile = (
  token: string,
  body: {displayName?: string; fcmToken?: string},
) => callBackendAuth<BackendUser>('/auth/sync', token, 'POST', body);

export const syncUserWithBackendAndFcmToken = (token: string, fcmToken: string) =>
  callBackendAuth<BackendUser>('/auth/sync', token, 'POST', {fcmToken});

export const updateBackendFcmToken = (token: string, fcmToken: string) =>
  callBackendAuth<BackendUser>('/auth/device-token', token, 'PUT', {fcmToken});

export const startSignupOtp = (body: {
  displayName: string;
  email: string;
  password: string;
}) => callPublicAuthEndpoint<SignupOtpState>('/auth/signup/start', body);

export const verifySignupOtp = (body: {email: string; otp: string}) =>
  callPublicAuthEndpoint<{email: string; user: BackendUser}>('/auth/signup/verify', body);

export const resendSignupOtp = (body: {email: string}) =>
  callPublicAuthEndpoint<SignupOtpState>('/auth/signup/resend-otp', body);

export const startForgotPasswordOtp = (body: {email: string}) =>
  callPublicAuthEndpoint<SignupOtpState>('/auth/forgot-password/start', body);

export const verifyForgotPasswordOtp = (body: {
  email: string;
  otp: string;
  newPassword: string;
}) => callPublicAuthEndpoint<{email: string}>('/auth/forgot-password/verify', body);

export const resendForgotPasswordOtp = (body: {email: string}) =>
  callPublicAuthEndpoint<SignupOtpState>('/auth/forgot-password/resend-otp', body);
