// ─────────────────────────────────────────────
//  useFeed — Feed data hook
// ─────────────────────────────────────────────
import { useCallback } from 'react';
import { useFeedStore } from '../store/feedStore';
import { feedApi }      from '../api/feedApi';

const toErrorMessage = (error: unknown): string => {
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
};

export function useFeed() {
  const {
    posts, isLoading, isRefreshing, hasMore, nextCursor,
    setPosts, appendPosts, setLoading, setRefreshing, setHasMore,
    toggleLike, toggleBookmark,
  } = useFeedStore();

  /** Initial load */
  const loadFeed = useCallback(async () => {
    if (isLoading || posts.length > 0) return;
    setLoading(true);
    try {
      const data = await feedApi.getPosts(null);
      setPosts(data.posts, data.nextCursor);
    } catch (error) {
      console.error('Failed to load feed:', toErrorMessage(error));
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
      setPosts(data.posts, data.nextCursor);
    } catch (error) {
      console.error('Failed to refresh feed:', toErrorMessage(error));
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
      console.error('Failed to load more posts:', toErrorMessage(error));
      setHasMore(false);
    } finally {
      setLoading(false);
    }
  }, [hasMore, isLoading, isRefreshing, nextCursor, setLoading, setHasMore, appendPosts]);

  const handleLike     = useCallback((id: string) => { toggleLike(id); },     [toggleLike]);
  const handleBookmark = useCallback((id: string) => { toggleBookmark(id); }, [toggleBookmark]);

  return {
    posts, isLoading, isRefreshing, hasMore,
    loadFeed, refreshFeed, loadMore,
    handleLike, handleBookmark,
  };
}
