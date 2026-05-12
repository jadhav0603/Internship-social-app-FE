import {create} from 'zustand';

interface NotificationStore {
  // Friend request badge on home header
  pendingFriendRequestCount: number;
  setPendingFriendRequestCount: (count: number) => void;
  decrementPendingFriendRequestCount: () => void;

  // Unread notification count (likes, comments, etc.)
  unreadNotificationCount: number;
  setUnreadNotificationCount: (count: number) => void;
  decrementUnreadNotificationCount: () => void;

  // Controls visibility of suggested users row after sending a friend request
  hasSentFriendRequest: boolean;
  setHasSentFriendRequest: (value: boolean) => void;

  resetNotificationState: () => void;
}

export const useNotificationStore = create<NotificationStore>(set => ({
  pendingFriendRequestCount: 0,
  setPendingFriendRequestCount: count =>
    set({pendingFriendRequestCount: Math.max(0, count)}),
  decrementPendingFriendRequestCount: () =>
    set(state => ({
      pendingFriendRequestCount: Math.max(
        0,
        state.pendingFriendRequestCount - 1,
      ),
    })),

  unreadNotificationCount: 0,
  setUnreadNotificationCount: count =>
    set({unreadNotificationCount: Math.max(0, count)}),
  decrementUnreadNotificationCount: () =>
    set(state => ({
      unreadNotificationCount: Math.max(0, state.unreadNotificationCount - 1),
    })),

  hasSentFriendRequest: false,
  setHasSentFriendRequest: value => set({hasSentFriendRequest: value}),

  resetNotificationState: () =>
    set({
      pendingFriendRequestCount: 0,
      unreadNotificationCount: 0,
      hasSentFriendRequest: false,
    }),
}));
