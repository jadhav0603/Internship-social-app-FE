// ─────────────────────────────────────────────
//  Zustand Feed Store
// ─────────────────────────────────────────────
import { create } from 'zustand';
import { Post } from '../types';

interface FeedStore {
  posts:        Post[];
  isLoading:    boolean;
  isRefreshing: boolean;
  hasMore:      boolean;
  nextCursor:   string | null;
  activeTab:    string;
  activePostUrl: string | null;

  // Actions
  setPosts:        (posts: Post[], nextCursor: string | null) => void;
  prependPost:     (post: Post) => void;
  appendPosts:     (posts: Post[], nextCursor: string | null) => void;
  updatePost:      (postId: string, updater: (post: Post) => Post) => void;
  toggleLike:      (postId: string) => void;
  toggleBookmark:  (postId: string) => void;
  setLoading:      (v: boolean) => void;
  setRefreshing:   (v: boolean) => void;
  setHasMore:      (v: boolean) => void;
  resetFeed:       () => void;
  setActiveTab:    (tab: string) => void;
  setActivePostUrl: (url: string | null) => void;
}

export const useFeedStore = create<FeedStore>((set) => ({
  posts:        [],
  isLoading:    false,
  isRefreshing: false,
  hasMore:      true,
  nextCursor:   null,
  activeTab:    'Home',
  activePostUrl: null,

  setPosts:       (posts, nextCursor) => set({ posts, nextCursor, hasMore: !!nextCursor }),
  prependPost:    (post) => set((s) => {
    // Avoid duplicate if the post already exists (e.g. from a refresh while we were prepending)
    if (s.posts.some((p) => p.id === post.id)) return s;
    return { posts: [post, ...s.posts], hasMore: s.hasMore };
  }),
  appendPosts:    (posts, nextCursor) => set((s) => {
    const existingIds = new Set(s.posts.map((post) => post.id));
    const uniquePosts = posts.filter((post) => !existingIds.has(post.id));

    if (uniquePosts.length === 0 && s.nextCursor === nextCursor && s.hasMore === !!nextCursor) {
      return s;
    }

    return {
      posts: uniquePosts.length > 0 ? [...s.posts, ...uniquePosts] : s.posts,
      nextCursor,
      hasMore: !!nextCursor,
    };
  }),
  updatePost:     (postId, updater) => set((s) => ({
    posts: s.posts.map((p) => (p.id === postId ? updater(p) : p)),
  })),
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
  resetFeed:      ()  => set({ posts: [], nextCursor: null, hasMore: true }),
  setActiveTab:   (tab) => set({ activeTab: tab }),
  setActivePostUrl: (url) => set({ activePostUrl: url }),
}));
