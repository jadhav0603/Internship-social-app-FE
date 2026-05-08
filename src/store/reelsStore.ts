import { create } from 'zustand';

export interface Reel {
  id: string;
  mediaUrl: string;
  thumbnailUrl?: string;
  mediaType: string;
  caption: string;
  likesCount: number;
  commentsCount: number;
  sharesCount: number;
  isLiked: boolean;
  isFollowing: boolean;
  author: {
    id: string;
    displayName: string;
    photoURL: string;
    firebaseUid: string;
  };
}

interface ReelsState {
  reels: Reel[];
  isLoading: boolean;
  error: string | null;
  page: number;
  hasMore: boolean;
  setReels: (reels: Reel[]) => void;
  appendReels: (reels: Reel[]) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setHasMore: (hasMore: boolean) => void;
  updateReel: (id: string, updates: Partial<Reel>) => void;
  reset: () => void;
}

export const useReelsStore = create<ReelsState>((set) => ({
  reels: [],
  isLoading: false,
  error: null,
  page: 1,
  hasMore: true,

  setReels: (reels) => set({ reels, page: 2, hasMore: reels.length >= 10, error: null }),

  appendReels: (newReels) =>
    set((state) => {
      const existingIds = new Set(state.reels.map((r) => r.id));
      const filtered = newReels.filter((r) => !existingIds.has(r.id));
      return {
        reels: [...state.reels, ...filtered],
        page: state.page + 1,
        hasMore: newReels.length >= 10,
      };
    }),

  setLoading: (loading) => set({ isLoading: loading }),

  setError: (error) => set({ error }),

  setHasMore: (hasMore) => set({ hasMore }),

  updateReel: (id, updates) =>
    set((state) => ({
      reels: state.reels.map((reel) =>
        reel.id === id ? { ...reel, ...updates } : reel,
      ),
    })),

  reset: () => set({ reels: [], isLoading: false, error: null, page: 1, hasMore: true }),
}));
