import auth from '@react-native-firebase/auth';
import {API_BASE_URL} from '../config/api';
import {TimeManagementSettings} from './settingsService';

type TimeManagementPayload = {
  timeManagement: TimeManagementSettings;
  usageByDaySeconds: Record<string, number>;
  usageUpdatedAt?: string | null;
};

type UsagePayload = {
  usageByDaySeconds: Record<string, number>;
  usageUpdatedAt?: string | null;
};

type NestedSettingsPayload = {
  settings?: {
    timeManagement?: TimeManagementSettings;
    timeUsage?: {
      dailySeconds?: Record<string, number>;
      updatedAt?: string | null;
    };
  };
};

type ApiResponse = {
  success: boolean;
  message?: string;
  data?: TimeManagementPayload | UsagePayload | NestedSettingsPayload;
};

const getAuthToken = async (): Promise<string> => {
  const token = await auth().currentUser?.getIdToken();
  if (!token) {
    throw new Error('User is not authenticated.');
  }
  return token;
};

const callApi = async <TBody extends Record<string, unknown> | undefined>(
  path: string,
  method: 'GET' | 'PUT' | 'POST',
  body?: TBody,
): Promise<ApiResponse> => {
  const token = await getAuthToken();
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const raw = await response.text();
  let payload: ApiResponse | null = null;

  try {
    payload = JSON.parse(raw) as ApiResponse;
  } catch {
    const snippet = raw.trim().slice(0, 80);
    if (__DEV__) {
      console.warn(
        `[Time API] non-JSON response for ${method} ${path} (${response.status}):`,
        snippet || '<empty>',
      );
    }
    throw new Error('Could not reach time management service. Please check backend connection.');
  }

  if (!response.ok || !payload.success) {
    throw new Error(payload.message || 'Time management request failed.');
  }

  return payload;
};

const normalizeTimeManagementPayload = (data: ApiResponse['data']): TimeManagementPayload | null => {
  if (!data) {
    return null;
  }

  if ('timeManagement' in data && data.timeManagement) {
    return {
      timeManagement: data.timeManagement,
      usageByDaySeconds: data.usageByDaySeconds ?? {},
      usageUpdatedAt: data.usageUpdatedAt ?? null,
    };
  }

  if ('settings' in data && data.settings?.timeManagement) {
    return {
      timeManagement: data.settings.timeManagement,
      usageByDaySeconds: data.settings.timeUsage?.dailySeconds ?? {},
      usageUpdatedAt: data.settings.timeUsage?.updatedAt ?? null,
    };
  }

  return null;
};

const normalizeUsagePayload = (data: ApiResponse['data']): UsagePayload | null => {
  if (!data) {
    return null;
  }

  if ('usageByDaySeconds' in data && data.usageByDaySeconds) {
    return {
      usageByDaySeconds: data.usageByDaySeconds,
      usageUpdatedAt: data.usageUpdatedAt ?? null,
    };
  }

  if ('settings' in data) {
    return {
      usageByDaySeconds: data.settings?.timeUsage?.dailySeconds ?? {},
      usageUpdatedAt: data.settings?.timeUsage?.updatedAt ?? null,
    };
  }

  return null;
};

export const fetchTimeManagementFromBackend = async (): Promise<TimeManagementPayload> => {
  const payload = await callApi('/settings/time-management', 'GET');
  const normalized = normalizeTimeManagementPayload(payload.data);

  if (!normalized) {
    throw new Error(payload.message || 'Could not load time management data.');
  }

  return normalized;
};

export const saveTimeManagementToBackend = async (
  timeManagement: TimeManagementSettings,
): Promise<TimeManagementPayload> => {
  const payload = await callApi('/settings/time-management', 'PUT', timeManagement);
  const normalized = normalizeTimeManagementPayload(payload.data);

  if (!normalized) {
    throw new Error(payload.message || 'Could not save time management settings.');
  }

  return normalized;
};

export const syncTimeUsageSessionToBackend = async (
  sessionStartMs: number,
  sessionEndMs: number,
  timezoneOffsetMinutes?: number,
): Promise<UsagePayload> => {
  const requestBody: {
    sessionStartMs: number;
    sessionEndMs: number;
    timezoneOffsetMinutes?: number;
  } = {
    sessionStartMs,
    sessionEndMs,
  };

  if (Number.isFinite(timezoneOffsetMinutes)) {
    requestBody.timezoneOffsetMinutes = Math.round(Number(timezoneOffsetMinutes));
  }

  const payload = await callApi('/settings/time-management/usage', 'POST', requestBody);
  const normalized = normalizeUsagePayload(payload.data);

  if (!normalized) {
    throw new Error(payload.message || 'Could not sync usage session.');
  }

  return normalized;
};

export const syncTimeUsageSnapshotToBackend = async (
  usageByDaySeconds: Record<string, number>,
): Promise<UsagePayload> => {
  const timezoneOffsetMinutes = new Date().getTimezoneOffset();
  const payload = await callApi('/settings/time-management/usage/snapshot', 'POST', {
    usageByDaySeconds,
    timezoneOffsetMinutes,
  });
  const normalized = normalizeUsagePayload(payload.data);

  if (!normalized) {
    throw new Error(payload.message || 'Could not sync usage snapshot.');
  }

  return normalized;
};
