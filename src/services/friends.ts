import auth from '@react-native-firebase/auth';
import {fetchApiWithFallback, markNonRetryable} from '../api/apiClient';

export type FriendRequestStatus = 'pending' | 'accepted' | 'rejected' | 'cancelled';

export type FriendRequestUser = {
  id: string;
  displayName: string;
  email: string;
  photoURL: string;
};

export type FriendRequestItem = {
  id: string;
  senderId: string;
  receiverId: string;
  status: FriendRequestStatus;
  respondedAt: string | null;
  createdAt: string;
  updatedAt: string;
  sender?: FriendRequestUser | null;
  receiver?: FriendRequestUser | null;
};

export type PaginatedFriendRequests = {
  items: FriendRequestItem[];
  page: number;
  limit: number;
  total: number;
};

export type FriendListItem = FriendRequestUser;

export type PaginatedFriends = {
  items: FriendListItem[];
  page: number;
  limit: number;
  total: number;
};

export type FriendshipState =
  | {state: 'not_friends'}
  | {state: 'outgoing_pending'; requestId: string}
  | {state: 'incoming_pending'; requestId: string}
  | {state: 'friends'};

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

const callFriendsApi = async <T>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
    body?: Record<string, unknown>;
    allowNullData?: boolean;
  } = {},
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
    throw new Error(payload.message || 'Unable to complete friend request action.');
  }

  if (!options.allowNullData && payload.data === undefined) {
    throw markNonRetryable(new Error(payload.message || 'Unable to complete friend request action.'));
  }

  return payload.data as T;
};

const withPagination = (path: string, page: number, limit: number) =>
  `${path}?page=${encodeURIComponent(page)}&limit=${encodeURIComponent(limit)}`;

export const sendFriendRequest = async (receiverId: string) => {
  const data = await callFriendsApi<{request: FriendRequestItem}>('/friends/requests', {
    method: 'POST',
    body: {receiverId},
  });

  return data.request;
};

export const respondToFriendRequest = async (requestId: string, action: 'accept' | 'reject') => {
  const data = await callFriendsApi<{request: FriendRequestItem}>(`/friends/requests/${requestId}`, {
    method: 'PATCH',
    body: {action},
  });

  return data.request;
};

export const cancelOutgoingFriendRequest = async (requestId: string): Promise<void> => {
  await callFriendsApi<null>(`/friends/requests/${requestId}`, {
    method: 'DELETE',
    allowNullData: true,
  });
};

export const fetchIncomingFriendRequests = (page = 1, limit = 20) =>
  callFriendsApi<PaginatedFriendRequests>(withPagination('/friends/requests/incoming', page, limit));

export const fetchOutgoingFriendRequests = (page = 1, limit = 20) =>
  callFriendsApi<PaginatedFriendRequests>(withPagination('/friends/requests/outgoing', page, limit));

export const fetchFriendsList = (page = 1, limit = 20) =>
  callFriendsApi<PaginatedFriends>(withPagination('/friends/list-friends', page, limit));

const findIncomingRequestForUser = async (userId: string) => {
  let page = 1;
  const limit = 50;

  while (true) {
    const response = await fetchIncomingFriendRequests(page, limit);
    const request = response.items.find(item => item.sender?.id === userId || item.senderId === userId);

    if (request) {
      return request;
    }

    const reachedEnd = page * limit >= response.total || response.items.length === 0;
    if (reachedEnd) {
      return null;
    }

    page += 1;
  }
};

const findOutgoingRequestForUser = async (userId: string) => {
  let page = 1;
  const limit = 50;

  while (true) {
    const response = await fetchOutgoingFriendRequests(page, limit);
    const request = response.items.find(item => item.receiver?.id === userId || item.receiverId === userId);

    if (request) {
      return request;
    }

    const reachedEnd = page * limit >= response.total || response.items.length === 0;
    if (reachedEnd) {
      return null;
    }

    page += 1;
  }
};

const isFriendWithUser = async (userId: string) => {
  let page = 1;
  const limit = 50;

  while (true) {
    const response = await fetchFriendsList(page, limit);
    const found = response.items.some(item => item.id === userId);

    if (found) {
      return true;
    }

    const reachedEnd = page * limit >= response.total || response.items.length === 0;
    if (reachedEnd) {
      return false;
    }

    page += 1;
  }
};

export const resolveFriendshipState = async (userId: string): Promise<FriendshipState> => {
  const [incoming, outgoing, isFriend] = await Promise.all([
    findIncomingRequestForUser(userId),
    findOutgoingRequestForUser(userId),
    isFriendWithUser(userId),
  ]);

  if (isFriend) {
    return {state: 'friends'};
  }

  if (incoming) {
    return {state: 'incoming_pending', requestId: incoming.id};
  }

  if (outgoing) {
    return {state: 'outgoing_pending', requestId: outgoing.id};
  }

  return {state: 'not_friends'};
};

export const fetchIncomingFriendRequestCount = async () => {
  const response = await fetchIncomingFriendRequests(1, 1);
  return Math.max(0, response.total || 0);
};

export const unfriendUser = async (friendUserId: string): Promise<void> => {
  await callFriendsApi<null>(`/friends/${friendUserId}`, {
    method: 'DELETE',
    allowNullData: true,
  });
};

export type MutualFriendUser = {
  id: string;
  displayName: string;
  email: string;
  photoURL: string;
};

export type PaginatedMutualFriends = {
  items: MutualFriendUser[];
  total: number;
  page: number;
  limit: number;
};

export type FriendListSort = 'latest' | 'oldest';

type FriendListOptions = {
  q?: string;
  sort?: FriendListSort;
};

const buildFriendListQuery = (
  basePath: string,
  page: number,
  limit: number,
  options?: FriendListOptions,
) => {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  if (options?.q?.trim()) {
    params.set('q', options.q.trim());
  }

  if (options?.sort) {
    params.set('sort', options.sort);
  }

  return `${basePath}?${params.toString()}`;
};

export const fetchMutualFriends = (
  targetUserId: string,
  page = 1,
  limit = 10,
  options?: FriendListOptions,
) =>
  callFriendsApi<PaginatedMutualFriends>(
    buildFriendListQuery(`/friends/mutual/${targetUserId}`, page, limit, options),
  );

export const fetchFriendList = (
  userId?: string,
  page = 1,
  limit = 20,
  options?: FriendListOptions,
) => {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  if (userId) {
    params.set('userId', userId);
  }

  if (options?.q?.trim()) {
    params.set('q', options.q.trim());
  }

  if (options?.sort) {
    params.set('sort', options.sort);
  }

  return callFriendsApi<PaginatedMutualFriends>(`/friends/list-friends?${params.toString()}`);
};
