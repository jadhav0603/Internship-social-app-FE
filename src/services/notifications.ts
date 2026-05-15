import auth from '@react-native-firebase/auth';
import {fetchApiWithFallback, markNonRetryable} from '../api/apiClient';

export type NotificationActor = {
  id: string;
  displayName: string;
  photoURL: string;
  firebaseUid: string;
};

export type NotificationType =
  | 'like_post'
  | 'like_comment'
  | 'comment'
  | 'comment_reply'
  | 'comment_mention'
  | 'friend_request'
  | 'friend_accepted';

export type NotificationItem = {
  id: string;
  type: NotificationType;
  isRead: boolean;
  postId: string | null;
  commentId: string | null;
  requestId: string | null;
  actor: NotificationActor | null;
  createdAt: string;
  updatedAt: string;
};

export type PaginatedNotifications = {
  items: NotificationItem[];
  page: number;
  limit: number;
  total: number;
  hasMore: boolean;
};

type ApiEnvelope<T> = {
  success: boolean;
  message?: string;
  data?: T;
};

const getAuthToken = async () => {
  const currentUser = auth().currentUser;
  if (!currentUser) {
    throw new Error('You need to be signed in to continue.');
  }
  return currentUser.getIdToken();
};

const callNotificationsApi = async <T>(
  path: string,
  options: {method?: 'GET' | 'PATCH'; body?: Record<string, unknown>} = {},
): Promise<T> => {
  const token = await getAuthToken();
  const response = await fetchApiWithFallback(path, {
    method: options.method || 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  const payload = (await response.json()) as ApiEnvelope<T>;

  if (!response.ok || !payload.success) {
    throw markNonRetryable(
      new Error(payload.message || 'Unable to complete notification action.'),
    );
  }

  if (payload.data === undefined) {
    throw markNonRetryable(
      new Error(payload.message || 'Unable to complete notification action.'),
    );
  }

  return payload.data as T;
};

export const fetchNotifications = (page = 1, limit = 20) =>
  callNotificationsApi<PaginatedNotifications>(
    `/notifications?page=${page}&limit=${limit}`,
  );

export const fetchUnreadNotificationCount = async (): Promise<number> => {
  const data = await callNotificationsApi<{count: number}>(
    '/notifications/unread-count',
  );
  return Math.max(0, data?.count || 0);
};

export const markNotificationRead = (notificationId: string) =>
  callNotificationsApi<NotificationItem>(
    `/notifications/${notificationId}/read`,
    {method: 'PATCH'},
  );

export const markAllNotificationsRead = () =>
  callNotificationsApi<null>('/notifications/read-all', {method: 'PATCH'});
