import { create } from 'zustand';

export const REELS_PAGE_SIZE = 8;

export interface Reel {
  id: string;
  mediaUrl: string;
  thumbnailUrl?: string;
  mediaType: string;
  caption: string;
  likesCount: number;
  commentsCount: number;
  likeSummary?: {
    total?: number;
    likedByCurrentUser?: boolean;
    likedUserNames?: string[];
    likedUsers?: Array<{
      id: string;
      name?: string;
      displayName?: string;
      photoURL?: string;
    }>;
  };
  sharesCount: number;
  isLiked: boolean;
  isBookmarked?: boolean;
  isFollowing: boolean;
  isFriend?: boolean;
  author: {
    id: string;
    displayName: string;
    photoURL: string;
    firebaseUid: string;
  };
}

export const isPlayableReel = (reel: Reel) => {
  const mediaUrl = reel.mediaUrl?.trim();
  const mediaType = reel.mediaType?.toLowerCase();

  return (
    !!mediaUrl &&
    (mediaUrl.startsWith('http://') || mediaUrl.startsWith('https://') || mediaUrl.startsWith('file://')) &&
    (!mediaType || mediaType === 'video' || mediaType.startsWith('video/'))
  );
};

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

  setReels: (reels) => set({ reels, page: 2, hasMore: reels.length >= REELS_PAGE_SIZE, error: null }),

  appendReels: (newReels) =>
    set((state) => {
      const existingIds = new Set(state.reels.map((r) => r.id));
      const filtered = newReels.filter((r) => !existingIds.has(r.id));
      return {
        reels: [...state.reels, ...filtered],
        page: state.page + 1,
        hasMore: newReels.length >= REELS_PAGE_SIZE,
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
