// ─────────────────────────────────────────────
//  Zustand Feed Store
// ─────────────────────────────────────────────
import { create } from 'zustand';
import { Post } from '../types';
import { MOCK_POSTS } from '../data/mockData';

interface FeedStore {
  posts:        Post[];
  isLoading:    boolean;
  isRefreshing: boolean;
  hasMore:      boolean;
  page:         number;
  activeTab:    string;
  activePostUrl: string | null;

  // Actions
  setPosts:        (posts: Post[]) => void;
  prependPost:     (post: Post) => void;
  appendPosts:     (posts: Post[]) => void;
  toggleLike:      (postId: string) => void;
  toggleBookmark:  (postId: string) => void;
  setLoading:      (v: boolean) => void;
  setRefreshing:   (v: boolean) => void;
  setHasMore:      (v: boolean) => void;
  incrementPage:   () => void;
  resetFeed:       () => void;
  setActiveTab:    (tab: string) => void;
  setActivePostUrl: (url: string | null) => void;
}

export const useFeedStore = create<FeedStore>((set) => ({
  posts:        MOCK_POSTS,
  isLoading:    false,
  isRefreshing: false,
  hasMore:      true,
  page:         1,
  activeTab:    'Home',
  activePostUrl: null,

  setPosts:       (posts) => set({ posts }),
  prependPost:    (post) => set((s) => ({ posts: [post, ...s.posts] })),
  appendPosts:    (posts) => set((s) => ({ posts: [...s.posts, ...posts], page: s.page + 1 })),
  toggleLike:     (postId) => set((s) => ({
    posts: s.posts.map((p) =>
      p.id === postId
        ? { ...p, isLiked: !p.isLiked, likesCount: p.isLiked ? p.likesCount - 1 : p.likesCount + 1 }
        : p,
    ),
  })),
  toggleBookmark: (postId) => set((s) => ({
    posts: s.posts.map((p) =>
      p.id === postId ? { ...p, isBookmarked: !p.isBookmarked } : p,
    ),
  })),
  setLoading:     (v) => set({ isLoading:    v }),
  setRefreshing:  (v) => set({ isRefreshing: v }),
  setHasMore:     (v) => set({ hasMore:      v }),
  incrementPage:  ()  => set((s) => ({ page: s.page + 1 })),
  resetFeed:      ()  => set({ posts: MOCK_POSTS, page: 1, hasMore: true }),
  setActiveTab:   (tab) => set({ activeTab: tab }),
  setActivePostUrl: (url) => set({ activePostUrl: url }),
}));
