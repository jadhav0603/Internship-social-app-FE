import auth from '@react-native-firebase/auth';
import {
  API_UPLOAD_TIMEOUT_MS,
  fetchApiWithFallback,
  fetchWithTimeout,
  markNonRetryable,
} from '../api/apiClient';
import {
  CreatePostPayload,
  CreatePostMediaPayload,
  LocalMediaDraft,
  MediaResourceType,
  Post,
  UploadSignatureResponse,
} from '../types';

type ApiEnvelope<T> = {
  success: boolean;
  message?: string;
  data?: T;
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
    const startsWithHtml = trimmedBody.startsWith('<');

    if (startsWithHtml) {
      throw new Error(fallbackMessage);
    }

    throw new Error(trimmedBody || fallbackMessage);
  }
};

const getAuthToken = async () => {
  const currentUser = auth().currentUser;

  if (!currentUser) {
    throw new Error('You need to be signed in to create a post.');
  }

  return currentUser.getIdToken();
};

const buildVideoThumbnailUrl = (cloudName: string, publicId: string) =>
  `https://res.cloudinary.com/${cloudName}/video/upload/so_0/${publicId}.jpg`;

const callProtectedFormData = async (
  path: string,
  formData: FormData,
): Promise<Record<string, unknown>> => {
  const token = await getAuthToken();
  const response = await fetchApiWithFallback(path, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    },
    body: formData,
    timeoutMs: API_UPLOAD_TIMEOUT_MS,
  });

  const payload = await readJsonResponse<Record<string, unknown>>(
    response,
    'The media upload endpoint returned an unexpected response. Check backend availability.',
  );

  if (!response.ok) {
    throw markNonRetryable(new Error(
      typeof payload.message === 'string' ? payload.message : 'Media upload failed.',
    ));
  }

  return payload;
};

const callProtectedJson = async <T>(
  path: string,
  method: 'POST' | 'PUT',
  body: unknown,
): Promise<T> => {
  const token = await getAuthToken();
  const response = await fetchApiWithFallback(path, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  const payload = await readJsonResponse<ApiEnvelope<T>>(
    response,
    'The backend returned an unexpected response. Check API_BASE_URL and backend availability.',
  );

  if (!response.ok || !payload.success || !payload.data) {
    throw markNonRetryable(new Error(payload.message || 'Request failed.'));
  }

  return payload.data;
};

export const getUploadSignature = (resourceType: MediaResourceType) =>
  callProtectedJson<UploadSignatureResponse>('/uploads/sign', 'POST', {resourceType});

export const uploadMedia = async (
  media: LocalMediaDraft,
): Promise<CreatePostMediaPayload> => {
  const formData = new FormData();
  formData.append('file', {
    uri: media.uri,
    type: media.type,
    name: media.name,
  } as any);

  const payload = await callProtectedFormData('/upload', formData);
  const mediaUrl = typeof payload.mediaUrl === 'string' ? payload.mediaUrl : '';
  const mediaType =
    payload.mediaType === 'video' || payload.mediaType === 'image'
      ? payload.mediaType
      : '';
  const publicId = typeof payload.publicId === 'string' ? payload.publicId : '';

  if (!mediaUrl || !mediaType || !publicId) {
    throw new Error('Media upload response is incomplete.');
  }

  return {
    resourceType: mediaType,
    secureUrl: mediaUrl,
    publicId,
    thumbnailUrl: typeof payload.thumbnailUrl === 'string' ? payload.thumbnailUrl : mediaUrl,
    format: typeof payload.format === 'string' ? payload.format : '',
    width: typeof payload.width === 'number' ? payload.width : media.width,
    height: typeof payload.height === 'number' ? payload.height : media.height,
    duration: typeof payload.duration === 'number' ? payload.duration : media.duration,
    bytes: typeof payload.bytes === 'number' ? payload.bytes : media.size,
  };
};

export const uploadMediaToCloudinary = async (
  media: LocalMediaDraft,
  signatureData: UploadSignatureResponse,
): Promise<CreatePostMediaPayload> => {
  const formData = new FormData();
  formData.append('file', {
    uri: media.uri,
    type: media.type,
    name: media.name,
  } as any);
  formData.append('api_key', signatureData.apiKey);
  formData.append('folder', signatureData.folder);
  formData.append('signature', signatureData.signature);
  formData.append('timestamp', String(signatureData.timestamp));

  const response = await fetchWithTimeout(signatureData.uploadUrl, {
    method: 'POST',
    body: formData,
  }, API_UPLOAD_TIMEOUT_MS);

  const payload = await readJsonResponse<Record<string, unknown>>(
    response,
    'Cloudinary returned an unexpected response. Check the upload URL and Cloudinary env configuration.',
  );

  if (!response.ok || !payload.secure_url || !payload.public_id) {
    throw new Error(
      typeof payload.error === 'object' && payload.error && 'message' in payload.error
        ? String(payload.error.message)
        : 'Cloudinary upload failed.',
    );
  }

  const publicId = String(payload.public_id);
  const secureUrl = String(payload.secure_url);
  const resourceType = signatureData.resourceType;

  return {
    resourceType,
    secureUrl,
    publicId,
    thumbnailUrl:
      resourceType === 'video'
        ? buildVideoThumbnailUrl(signatureData.cloudName, publicId)
        : secureUrl,
    format: typeof payload.format === 'string' ? payload.format : '',
    width: typeof payload.width === 'number' ? payload.width : media.width,
    height: typeof payload.height === 'number' ? payload.height : media.height,
    duration: typeof payload.duration === 'number' ? payload.duration : media.duration,
    bytes: typeof payload.bytes === 'number' ? payload.bytes : media.size,
  };
};

export const createPost = (payload: CreatePostPayload) =>
  callProtectedJson<Post>('/posts', 'POST', payload);
