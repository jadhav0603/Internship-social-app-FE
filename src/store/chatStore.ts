import {create} from 'zustand';

type UnreadMap = Record<string, number>;

const getTotalUnread = (items: UnreadMap) =>
  Object.values(items).reduce((sum, count) => sum + count, 0);

interface ChatStore {
  totalUnread: number;
  unreadByConversation: UnreadMap;
  setTotalUnread: (count: number) => void;
  hydrateUnread: (items: Array<{id: string; unreadCount?: number | null}>) => void;
  upsertConversationUnread: (
    conversationId: string,
    unreadCount?: number | null,
  ) => void;
  resetUnread: () => void;
}

export const useChatStore = create<ChatStore>(set => ({
  totalUnread: 0,
  unreadByConversation: {},
  setTotalUnread: count =>
    set(state => ({
      totalUnread: Math.max(0, count),
      unreadByConversation:
        Object.keys(state.unreadByConversation).length === 0
          ? state.unreadByConversation
          : state.unreadByConversation,
    })),
  hydrateUnread: items =>
    set(() => {
      const unreadByConversation = items.reduce<UnreadMap>((acc, item) => {
        acc[item.id] = Math.max(0, item.unreadCount || 0);
        return acc;
      }, {});

      return {
        unreadByConversation,
        totalUnread: getTotalUnread(unreadByConversation),
      };
    }),
  upsertConversationUnread: (conversationId, unreadCount) =>
    set(state => {
      const unreadByConversation = {
        ...state.unreadByConversation,
        [conversationId]: Math.max(0, unreadCount || 0),
      };

      return {
        unreadByConversation,
        totalUnread: getTotalUnread(unreadByConversation),
      };
    }),
  resetUnread: () =>
    set({
      totalUnread: 0,
      unreadByConversation: {},
    }),
}));
