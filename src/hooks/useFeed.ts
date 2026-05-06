// ─────────────────────────────────────────────
//  useFeed — Feed data hook
// ─────────────────────────────────────────────
import { useCallback } from 'react';
import { useFeedStore } from '../store/feedStore';
import { feedApi }      from '../api/feedApi';

export function useFeed() {
  const {
    posts, isLoading, isRefreshing, hasMore, page,
    setPosts, appendPosts, setLoading, setRefreshing, setHasMore,
    toggleLike, toggleBookmark,
  } = useFeedStore();

  /** Initial load */
  const loadFeed = useCallback(async () => {
    if (isLoading) return;
    setLoading(true);
    try {
      const data = await feedApi.getPosts(1);
      setPosts(data);
    } finally {
      setLoading(false);
    }
  }, [isLoading, setLoading, setPosts]);

  /** Pull-to-refresh */
  const refreshFeed = useCallback(async () => {
    setRefreshing(true);
    try {
      const data = await feedApi.getPosts(1);
      setPosts(data);
    } finally {
      setRefreshing(false);
    }
  }, [setRefreshing, setPosts]);

  /** Infinite scroll — load next page */
  const loadMore = useCallback(async () => {
    if (!hasMore || isLoading) return;
    setLoading(true);
    try {
      const nextPage = page + 1;
      const data = await feedApi.getPosts(nextPage);
      if (data.length === 0) {
        setHasMore(false);
      } else {
        appendPosts(data);
      }
    } finally {
      setLoading(false);
    }
  }, [hasMore, isLoading, page, setLoading, setHasMore, appendPosts]);

  const handleLike     = useCallback((id: string) => { toggleLike(id); },     [toggleLike]);
  const handleBookmark = useCallback((id: string) => { toggleBookmark(id); }, [toggleBookmark]);

  return {
    posts, isLoading, isRefreshing, hasMore,
    loadFeed, refreshFeed, loadMore,
    handleLike, handleBookmark,
  };
}
