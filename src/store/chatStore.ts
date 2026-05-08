import { create } from 'zustand';

interface ChatStore {
  totalUnread: number;
  setTotalUnread: (count: number) => void;
}

export const useChatStore = create<ChatStore>(set => ({
  totalUnread: 0,
  setTotalUnread: (count: number) => set({ totalUnread: count }),
}));
