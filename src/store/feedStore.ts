// ─────────────────────────────────────────────
//  Zustand Feed Store
// ─────────────────────────────────────────────
import { create } from 'zustand';
import { Post } from '../types';

type SyncedPostState = Pick<
  Post,
  'commentsCount' | 'isBookmarked' | 'isLiked' | 'likesCount' | 'sharesCount'
>;

export const extractSyncedPostState = (post: Post): SyncedPostState => ({
  commentsCount: post.commentsCount,
  isBookmarked: post.isBookmarked,
  isLiked: post.isLiked,
  likesCount: post.likesCount,
  sharesCount: post.sharesCount,
});

export const applySyncedPostState = (
  post: Post,
  syncedState?: Partial<SyncedPostState>,
): Post => (syncedState ? { ...post, ...syncedState } : post);

interface FeedStore {
  posts: Post[];
  syncedPostsById: Record<string, Partial<SyncedPostState>>;
  isLoading: boolean;
  isRefreshing: boolean;
  hasMore: boolean;
  nextCursor: string | null;
  activeTab: string;
  activePostUrl: string | null;
  isMutedGlobal: boolean;

  // Actions
  setPosts: (posts: Post[], nextCursor: string | null) => void;
  prependPost: (post: Post) => void;
  appendPosts: (posts: Post[], nextCursor: string | null) => void;
  updatePost: (postId: string, updater: (post: Post) => Post) => void;
  syncPostState: (
    postId: string,
    syncedState: Partial<SyncedPostState>,
  ) => void;
  toggleLike: (postId: string) => void;
  toggleBookmark: (postId: string) => void;
  setLoading: (v: boolean) => void;
  setRefreshing: (v: boolean) => void;
  setHasMore: (v: boolean) => void;
  resetFeed: () => void;
  setActiveTab: (tab: string) => void;
  setActivePostUrl: (url: string | null) => void;
  setIsMutedGlobal: (v: boolean) => void;
}

export const useFeedStore = create<FeedStore>(set => ({
  posts: [],
  syncedPostsById: {},
  isLoading: false,
  isRefreshing: false,
  hasMore: true,
  nextCursor: null,
  activeTab: 'Home',
  activePostUrl: null,
  isMutedGlobal: false, // Default audio on as requested

  setPosts: (posts, nextCursor) =>
    set(s => ({
      posts: posts.map(post =>
        applySyncedPostState(post, s.syncedPostsById[post.id]),
      ),
      nextCursor,
      hasMore: !!nextCursor,
    })),
  prependPost: post =>
    set(s => {
      // Avoid duplicate if the post already exists (e.g. from a refresh while we were prepending)
      if (s.posts.some(p => p.id === post.id)) return s;
      return {
        posts: [
          applySyncedPostState(post, s.syncedPostsById[post.id]),
          ...s.posts,
        ],
      };
    }),
  appendPosts: (posts, nextCursor) =>
    set(s => ({
      // Filter out duplicates
      posts: [
        ...s.posts,
        ...posts
          .filter(p => !s.posts.some(sp => sp.id === p.id))
          .map(post => applySyncedPostState(post, s.syncedPostsById[post.id])),
      ],
      nextCursor,
      hasMore: !!nextCursor,
    })),
  updatePost: (postId, updater) =>
    set(s => {
      let nextSyncedState: Partial<SyncedPostState> | null = null;

      const nextPosts = s.posts.map(p => {
        if (p.id !== postId) {
          return p;
        }

        const nextPost = updater(p);
        nextSyncedState = extractSyncedPostState(nextPost);
        return nextPost;
      });

      if (!nextSyncedState) {
        return { posts: nextPosts };
      }

      return {
        posts: nextPosts,
        syncedPostsById: {
          ...s.syncedPostsById,
          [postId]: {
            ...s.syncedPostsById[postId],
            ...nextSyncedState,
          },
        },
      };
    }),
  syncPostState: (postId, syncedState) =>
    set(s => ({
      posts: s.posts.map(p =>
        p.id === postId ? applySyncedPostState(p, syncedState) : p,
      ),
      syncedPostsById: {
        ...s.syncedPostsById,
        [postId]: {
          ...s.syncedPostsById[postId],
          ...syncedState,
        },
      },
    })),
  toggleLike: postId =>
    set(s => {
      const currentPost = s.posts.find(post => post.id === postId);

      if (!currentPost) {
        return s;
      }

      const nextState = {
        isLiked: !currentPost.isLiked,
        likesCount: currentPost.isLiked
          ? currentPost.likesCount - 1
          : currentPost.likesCount + 1,
      };

      return {
        posts: s.posts.map(p => (p.id === postId ? { ...p, ...nextState } : p)),
        syncedPostsById: {
          ...s.syncedPostsById,
          [postId]: {
            ...s.syncedPostsById[postId],
            ...nextState,
          },
        },
      };
    }),
  toggleBookmark: postId =>
    set(s => {
      const currentPost = s.posts.find(post => post.id === postId);

      if (!currentPost) {
        return s;
      }

      const nextState = {
        isBookmarked: !currentPost.isBookmarked,
      };

      return {
        posts: s.posts.map(p => (p.id === postId ? { ...p, ...nextState } : p)),
        syncedPostsById: {
          ...s.syncedPostsById,
          [postId]: {
            ...s.syncedPostsById[postId],
            ...nextState,
          },
        },
      };
    }),
  setLoading: v => set({ isLoading: v }),
  setRefreshing: v => set({ isRefreshing: v }),
  setHasMore: v => set({ hasMore: v }),
  resetFeed: () => set({ posts: [], nextCursor: null, hasMore: true }),
  setActiveTab: tab => set({ activeTab: tab }),
  setActivePostUrl: url => set({ activePostUrl: url }),
  setIsMutedGlobal: v => set({ isMutedGlobal: v }),
}));
