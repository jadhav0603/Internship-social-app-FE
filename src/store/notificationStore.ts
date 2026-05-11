import {create} from 'zustand';

interface NotificationStore {
  pendingFriendRequestCount: number;
  setPendingFriendRequestCount: (count: number) => void;
  decrementPendingFriendRequestCount: () => void;
  resetNotificationState: () => void;
}

export const useNotificationStore = create<NotificationStore>(set => ({
  pendingFriendRequestCount: 0,
  setPendingFriendRequestCount: count =>
    set({
      pendingFriendRequestCount: Math.max(0, count),
    }),
  decrementPendingFriendRequestCount: () =>
    set(state => ({
      pendingFriendRequestCount: Math.max(0, state.pendingFriendRequestCount - 1),
    })),
  resetNotificationState: () =>
    set({
      pendingFriendRequestCount: 0,
    }),
}));
