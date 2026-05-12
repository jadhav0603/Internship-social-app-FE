import {create} from 'zustand';

type UnreadMap = Record<string, number>;
type MutedMap = Record<string, boolean>;

const getTotalUnreadChats = (items: UnreadMap) =>
  Object.values(items).reduce(
    (sum, count) => sum + (Number(count) > 0 ? 1 : 0),
    0,
  );

interface ChatStore {
  activeConversationId: string | null;
  totalUnread: number;
  unreadByConversation: UnreadMap;
  mutedByConversation: MutedMap;
  setActiveConversationId: (conversationId: string | null) => void;
  setTotalUnread: (count: number) => void;
  hydrateUnread: (
    items: Array<{
      id: string;
      unreadCount?: number | null;
      isMutedMessages?: boolean | null;
    }>,
  ) => void;
  upsertConversationUnread: (
    conversationId: string,
    unreadCount?: number | null,
  ) => void;
  upsertConversationPreferences: (
    conversationId: string,
    preferences: {
      isMutedMessages?: boolean | null;
    },
  ) => void;
  resetUnread: () => void;
}

export const useChatStore = create<ChatStore>(set => ({
  activeConversationId: null,
  totalUnread: 0,
  unreadByConversation: {},
  mutedByConversation: {},
  setActiveConversationId: conversationId =>
    set({
      activeConversationId: conversationId,
    }),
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
      const mutedByConversation = items.reduce<MutedMap>((acc, item) => {
        acc[item.id] = Boolean(item.isMutedMessages);
        return acc;
      }, {});

      return {
        unreadByConversation,
        mutedByConversation,
        totalUnread: getTotalUnreadChats(unreadByConversation),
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
        totalUnread: getTotalUnreadChats(unreadByConversation),
      };
    }),
  upsertConversationPreferences: (conversationId, preferences) =>
    set(state => ({
      mutedByConversation:
        preferences.isMutedMessages === undefined
          ? state.mutedByConversation
          : {
              ...state.mutedByConversation,
              [conversationId]: Boolean(preferences.isMutedMessages),
            },
    })),
  resetUnread: () =>
    set({
      activeConversationId: null,
      totalUnread: 0,
      unreadByConversation: {},
      mutedByConversation: {},
    }),
}));
