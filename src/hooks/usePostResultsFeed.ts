import auth from '@react-native-firebase/auth';
import {useFocusEffect} from '@react-navigation/native';
import {useCallback, useEffect, useRef, useState} from 'react';
import {postsApi} from '../api/postsApi';
import {PostFeedSourceConfig} from '../navigation/routeParams';
import {type Post} from '../types';

const RESULTS_PAGE_LIMIT = 10;
const RESULTS_CACHE_TTL_MS = 45_000;

const resultsFeedCache = new Map<
  string,
  {expiresAt: number; nextCursor: string | null; posts: Post[]}
>();

const getSourceCacheKey = (source: PostFeedSourceConfig) => JSON.stringify(source);

const mergePostsById = (currentPosts: Post[], nextPosts: Post[]) => {
  const seen = new Set<string>();

  return [...currentPosts, ...nextPosts].filter(post => {
    if (seen.has(post.id)) {
      return false;
    }

    seen.add(post.id);
    return true;
  });
};

const movePostToFront = (posts: Post[], postId?: string) => {
  if (!postId) {
    return posts;
  }

  const selectedIndex = posts.findIndex(post => post.id === postId);

  if (selectedIndex <= 0) {
    return posts;
  }

  return [posts[selectedIndex], ...posts.slice(0, selectedIndex), ...posts.slice(selectedIndex + 1)];
};

const buildPostFeedParams = (
  source: PostFeedSourceConfig,
  cursor: string | null,
) => {
  const baseParams = {
    cursor,
    limit: RESULTS_PAGE_LIMIT,
  };

  if (source.type === 'profile') {
    return {
      ...baseParams,
      authorId: source.userId,
    };
  }

  if (source.type === 'post') {
    return {
      ...baseParams,
      postId: !cursor ? source.postId : undefined,
    };
  }

  if (source.type === 'tag') {
    return {
      ...baseParams,
      postId: !cursor ? source.postId : undefined,
      tag: source.value,
    };
  }

  return {
    ...baseParams,
    location: source.value,
    postId: !cursor ? source.postId : undefined,
  };
};

export const usePostResultsFeed = (source: PostFeedSourceConfig) => {
  const user = auth().currentUser;
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const sourceCacheKey = getSourceCacheKey(source);
  const loadingMoreRef = useRef(false);
  const nextCursorRef = useRef<string | null>(null);
  const postsRef = useRef<Post[]>([]);

  useEffect(() => {
    loadingMoreRef.current = loadingMore;
  }, [loadingMore]);

  useEffect(() => {
    nextCursorRef.current = nextCursor;
  }, [nextCursor]);

  useEffect(() => {
    postsRef.current = posts;
  }, [posts]);

  const loadPosts = useCallback(
    async (mode: 'initial' | 'refresh' | 'loadMore' = 'initial') => {
      if (source.type === 'profile' && !source.userId?.trim()) {
        setPosts([]);
        setNextCursor(null);
        setMessage('Unable to load posts for this profile.');
        setLoading(false);
        setRefreshing(false);
        setLoadingMore(false);
        return;
      }

      if (!user) {
        setMessage('No authenticated user found.');
        setLoading(false);
        setRefreshing(false);
        setLoadingMore(false);
        return;
      }

      if (mode === 'refresh') {
        setRefreshing(true);
      } else if (mode === 'loadMore') {
        if (!nextCursorRef.current || loadingMoreRef.current) {
          return;
        }

        loadingMoreRef.current = true;
        setLoadingMore(true);
      } else {
        const cached = resultsFeedCache.get(sourceCacheKey);
        if (cached && cached.expiresAt > Date.now()) {
          setPosts(cached.posts);
          setNextCursor(cached.nextCursor);
          setMessage(null);
          setLoading(false);
          return;
        }

        setLoading(true);
      }

      try {
        const token = await user.getIdToken();
        const response = await postsApi.getPostsFeed(
          token,
          buildPostFeedParams(
            source,
            mode === 'loadMore' ? nextCursorRef.current : null,
          ),
        );
        const orderedPosts = movePostToFront(
          response.posts,
          source.type === 'profile' ? undefined : mode === 'loadMore' ? undefined : source.postId,
        );

        setPosts(currentPosts => {
          const nextPosts =
            mode === 'loadMore'
              ? mergePostsById(currentPosts, orderedPosts)
              : orderedPosts;

          postsRef.current = nextPosts;
          return nextPosts;
        });
        setNextCursor(response.nextCursor);
        nextCursorRef.current = response.nextCursor;
        if (mode !== 'loadMore') {
          resultsFeedCache.set(sourceCacheKey, {
            expiresAt: Date.now() + RESULTS_CACHE_TTL_MS,
            nextCursor: response.nextCursor,
            posts: orderedPosts,
          });
        }
        setMessage(null);
      } catch (error) {
        if (mode !== 'loadMore' || postsRef.current.length === 0) {
          setMessage(error instanceof Error ? error.message : 'Unable to load posts.');
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
        setLoadingMore(false);
        loadingMoreRef.current = false;
      }
    },
    [loadingMore, nextCursor, posts.length, source, sourceCacheKey, user],
  );

  useFocusEffect(
    useCallback(() => {
      void loadPosts('initial');
    }, [loadPosts]),
  );

  const handleRefresh = useCallback(async () => {
    await loadPosts('refresh');
  }, [loadPosts]);

  const handleLoadMore = useCallback(() => {
    if (!nextCursor || loading || refreshing) {
      return;
    }

    void loadPosts('loadMore');
  }, [loadPosts, loading, nextCursor, refreshing]);

  const handleLike = useCallback((postId: string) => {
    setPosts(currentPosts =>
      currentPosts.map(post =>
        post.id === postId
          ? {
              ...post,
              isLiked: !post.isLiked,
              likesCount: post.likesCount + (post.isLiked ? -1 : 1),
            }
          : post,
      ),
    );
  }, []);

  const handleBookmark = useCallback((postId: string) => {
    setPosts(currentPosts =>
      currentPosts.map(post =>
        post.id === postId ? {...post, isBookmarked: !post.isBookmarked} : post,
      ),
    );
  }, []);

  const updatePostById = useCallback((postId: string, updater: (post: Post) => Post) => {
    setPosts(currentPosts =>
      currentPosts.map(post => (post.id === postId ? updater(post) : post)),
    );
  }, []);

  return {
    handleBookmark,
    handleLike,
    handleLoadMore,
    handleRefresh,
    loading,
    loadingMore,
    message,
    posts,
    refreshing,
    updatePostById,
  };
};
