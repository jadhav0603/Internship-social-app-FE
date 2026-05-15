// ─────────────────────────────────────────────
//  useFeed — Feed data hook
// ─────────────────────────────────────────────
import { useCallback } from 'react';
import { useFeedStore } from '../store/feedStore';
import { feedApi }      from '../api/feedApi';
import { socialApi } from '../api/socialApi';
import { showToast } from '../components/common/ThemedToast';

const FEED_CACHE_TTL_MS = 45_000;

let initialFeedPromise: Promise<Awaited<ReturnType<typeof feedApi.getPosts>>> | null = null;
let lastInitialFeedLoadedAt = 0;

const toErrorMessage = (error: unknown): string => {
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
};

const warnFeedFailure = (message: string, error: unknown) => {
  if (__DEV__) {
    console.warn(message, toErrorMessage(error));
  }
};

export function useFeed() {
  const {
    posts, isLoading, isRefreshing, hasMore, nextCursor,
    setPosts, appendPosts, setLoading, setRefreshing, setHasMore,
    updatePost, toggleBookmark,
  } = useFeedStore();

  /** Initial load */
  const loadFeed = useCallback(async () => {
    if (isLoading || posts.length > 0) return;
    setLoading(true);
    try {
      if (!initialFeedPromise || Date.now() - lastInitialFeedLoadedAt >= FEED_CACHE_TTL_MS) {
        initialFeedPromise = feedApi.getPosts(null).finally(() => {
          initialFeedPromise = null;
        });
      }

      const data = await initialFeedPromise;
      lastInitialFeedLoadedAt = Date.now();
      setPosts(data.posts, data.nextCursor);
    } catch (error) {
      warnFeedFailure('Failed to load feed:', error);
      setHasMore(false);
    } finally {
      setLoading(false);
    }
  }, [isLoading, posts.length, setLoading, setPosts, setHasMore]);

  /** Pull-to-refresh */
  const refreshFeed = useCallback(async () => {
    setRefreshing(true);
    try {
      const data = await feedApi.getPosts(null);
      lastInitialFeedLoadedAt = Date.now();
      setPosts(data.posts, data.nextCursor);
    } catch (error) {
      warnFeedFailure('Failed to refresh feed:', error);
    } finally {
      setRefreshing(false);
    }
  }, [setRefreshing, setPosts]);

  /** Infinite scroll — load next batch */
  const loadMore = useCallback(async () => {
    if (!hasMore || isLoading || isRefreshing || !nextCursor) return;
    setLoading(true);
    try {
      const data = await feedApi.getPosts(nextCursor);
      if (data.posts.length === 0) {
        setHasMore(false);
      } else {
        appendPosts(data.posts, data.nextCursor);
      }
    } catch (error) {
      warnFeedFailure('Failed to load more posts:', error);
      setHasMore(false);
    } finally {
      setLoading(false);
    }
  }, [hasMore, isLoading, isRefreshing, nextCursor, setLoading, setHasMore, appendPosts]);

  const handleLike = useCallback(async (id: string) => {
    const currentPost = posts.find(post => post.id === id);

    if (!currentPost) {
      return;
    }

    const optimisticLiked = !currentPost.isLiked;
    const optimisticCount = Math.max(
      0,
      currentPost.likesCount + (optimisticLiked ? 1 : -1),
    );

    updatePost(id, post => ({
      ...post,
      isLiked: optimisticLiked,
      likesCount: optimisticCount,
    }));

    try {
      const result = await socialApi.togglePostLike(id);

      updatePost(id, post => ({
        ...post,
        isLiked: result.action === 'liked',
        likesCount: optimisticCount,
      }));
    } catch (error) {
      updatePost(id, post => ({
        ...post,
        isLiked: currentPost.isLiked,
        likesCount: currentPost.likesCount,
      }));
      warnFeedFailure('Failed to toggle post like:', error);
    }
  }, [posts, updatePost]);

  const handleBookmark = useCallback(async (id: string) => {
    const currentPost = posts.find(post => post.id === id);

    if (!currentPost) {
      return;
    }

    const willBeSaved = !currentPost.isBookmarked;

    // Optimistic update
    toggleBookmark(id);

    // Show toast immediately (optimistic)
    if (willBeSaved) {
      showToast('Post saved', 'success', 2500);
    } else {
      showToast('Post removed from saved', 'info', 2000);
    }

    try {
      const result = await socialApi.toggleSavePost(id);
      
      // Sync with backend if optimistic state was wrong
      if (result.isBookmarked !== willBeSaved) {
        toggleBookmark(id);
      }
    } catch (error) {
      // Revert optimistic update on failure
      toggleBookmark(id);
      warnFeedFailure('Failed to toggle bookmark:', error);
    }
  }, [posts, toggleBookmark]);

  return {
    posts, isLoading, isRefreshing, hasMore,
    loadFeed, refreshFeed, loadMore,
    handleLike, handleBookmark,
  };
}
