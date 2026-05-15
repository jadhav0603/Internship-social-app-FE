import {startTransition, useCallback, useEffect, useRef, useState} from 'react';

import {feedApi} from '../../api/feedApi';
import {reelsApi} from '../../api/reelsApi';
import {isPlayableReel, Reel} from '../../store/reelsStore';
import {Post} from '../../types';
import {ExploreItem, ExploreTileVariant} from './explore.types';

const EXPLORE_POST_BATCH_SIZE = 12;
const EXPLORE_REEL_BATCH_SIZE = 6;
const EXPLORE_COLUMN_COUNT = 2;
const HERO_BALANCE_THRESHOLD = 0.24;
const HERO_LOOKAHEAD_LIMIT = 8;

type ExplorePaginationState = {
  hasMorePosts: boolean;
  hasMoreReels: boolean;
  postCursor: string | null;
  reelPage: number;
};

const createInitialPaginationState = (): ExplorePaginationState => ({
  hasMorePosts: true,
  hasMoreReels: true,
  postCursor: null,
  reelPage: 1,
});

const getErrorMessage = (error: unknown) =>
  error instanceof Error
    ? error.message
    : 'We could not load Explore right now.';

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

const hashString = (value: string) => {
  let hash = 0;

  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) | 0;
  }

  return Math.abs(hash);
};

const createExploreKey = (type: 'post' | 'reel', contentId: string) =>
  `${type}:${contentId}`;

const resolvePostImageUri = (post: Post) =>
  post.media?.thumbnailUrl ||
  post.thumbnailUrl ||
  post.imageUrl ||
  post.mediaUrl ||
  '';

const resolveReelImageUri = (reel: Reel) => reel.thumbnailUrl || reel.mediaUrl || '';

const resolvePostAspectRatio = (post: Post) => {
  if (typeof post.aspectRatio === 'number' && Number.isFinite(post.aspectRatio)) {
    return clamp(post.aspectRatio, 0.65, 1.9);
  }

  const width = Number(post.media?.width);
  const height = Number(post.media?.height);

  if (width > 0 && height > 0) {
    return clamp(width / height, 0.65, 1.9);
  }

  if (post.postType === 'text') {
    return 1.4;
  }

  if (post.mediaType === 'video' || post.postType === 'video') {
    return 0.72;
  }

  return 1;
};

const resolveReelAspectRatio = (reel: Reel & {media?: Post['media']}) => {
  const width = Number(reel.media?.width);
  const height = Number(reel.media?.height);

  if (width > 0 && height > 0) {
    return clamp(width / height, 0.56, 1.3);
  }

  return 0.68;
};

const resolveVariant = ({
  aspectRatio,
  hash,
  type,
  isTextOnly,
}: {
  aspectRatio: number;
  hash: number;
  isTextOnly: boolean;
  type: 'post' | 'reel';
}): {aspectRatio: number; span: 1 | 2; variant: ExploreTileVariant} => {
  if (isTextOnly) {
    return {
      aspectRatio: 1.85,
      span: 2,
      variant: 'hero',
    };
  }

  if (type === 'reel') {
    if (hash % 7 === 0) {
      return {
        aspectRatio: 1.6,
        span: 2,
        variant: 'hero',
      };
    }

    return {
      aspectRatio: hash % 3 === 0 ? 0.82 : 0.68,
      span: 1,
      variant: 'tall',
    };
  }

  if (aspectRatio > 1.25 && hash % 5 === 0) {
    return {
      aspectRatio: 1.65,
      span: 2,
      variant: 'hero',
    };
  }

  if (aspectRatio < 0.9 || hash % 4 === 0) {
    return {
      aspectRatio: clamp(aspectRatio, 0.74, 0.92),
      span: 1,
      variant: 'tall',
    };
  }

  return {
    aspectRatio: clamp(aspectRatio, 0.95, 1.15),
    span: 1,
    variant: 'compact',
  };
};

const createPostExploreItem = (
  post: Post,
  refreshSeed: number,
): ExploreItem => {
  const hash = hashString(`post:${post.id}:${refreshSeed}`);
  const aspectRatio = resolvePostAspectRatio(post);
  const title = post.caption?.trim() || post.location?.trim() || 'Post';
  const isTextOnly = post.postType === 'text' && !resolvePostImageUri(post);
  const layout = resolveVariant({
    aspectRatio,
    hash,
    isTextOnly,
    type: 'post',
  });

  return {
    id: createExploreKey('post', post.id),
    contentId: post.id,
    type: 'post',
    variant: layout.variant,
    span: layout.span,
    aspectRatio: layout.aspectRatio,
    imageUri: resolvePostImageUri(post) || undefined,
    title,
    subtitle: post.user?.displayName || post.user?.username || 'Post',
    location: post.location,
    post,
  };
};

const createReelExploreItem = (
  reel: Reel,
  refreshSeed: number,
): ExploreItem => {
  const hash = hashString(`reel:${reel.id}:${refreshSeed}`);
  const layout = resolveVariant({
    aspectRatio: resolveReelAspectRatio(reel as Reel & {media?: Post['media']}),
    hash,
    isTextOnly: false,
    type: 'reel',
  });

  return {
    id: createExploreKey('reel', reel.id),
    contentId: reel.id,
    type: 'reel',
    variant: layout.variant,
    span: layout.span,
    aspectRatio: layout.aspectRatio,
    imageUri: resolveReelImageUri(reel) || undefined,
    title: reel.caption?.trim() || 'Reel',
    subtitle: reel.author?.displayName || 'Reel',
    reel,
  };
};

const sortBySeed = <T extends {id: string}>(
  items: T[],
  seed: number,
  namespace: string,
) =>
  [...items].sort(
    (left, right) =>
      hashString(`${namespace}:${seed}:${left.id}`) -
      hashString(`${namespace}:${seed}:${right.id}`),
  );

const mixExploreItems = ({
  posts,
  reels,
  refreshSeed,
}: {
  posts: Post[];
  reels: Reel[];
  refreshSeed: number;
}) => {
  const postQueue = sortBySeed(posts, refreshSeed, 'posts');
  const reelQueue = sortBySeed(reels, refreshSeed, 'reels');
  const mixed: ExploreItem[] = [];
  let postStreak = 0;
  let reelSpacing = 2 + (refreshSeed % 2);

  while (postQueue.length > 0 || reelQueue.length > 0) {
    const shouldTakeReel =
      reelQueue.length > 0 &&
      (postQueue.length === 0 || postStreak >= reelSpacing);

    if (shouldTakeReel) {
      const nextReel = reelQueue.shift();

      if (nextReel) {
        mixed.push(createReelExploreItem(nextReel, refreshSeed + mixed.length));
        postStreak = 0;
        reelSpacing = 2 + (hashString(`spacing:${refreshSeed}:${mixed.length}`) % 3);
      }

      continue;
    }

    const nextPost = postQueue.shift();

    if (nextPost) {
      mixed.push(createPostExploreItem(nextPost, refreshSeed + mixed.length));
      postStreak += 1;
      continue;
    }

    const trailingReel = reelQueue.shift();

    if (trailingReel) {
      mixed.push(createReelExploreItem(trailingReel, refreshSeed + mixed.length));
    }
  }

  return mixed;
};

const getItemHeightUnits = (item: ExploreItem) => {
  const safeAspectRatio = clamp(item.aspectRatio || 1, 0.45, 2.4);
  const widthUnits = item.span;
  const estimatedHeight = widthUnits / safeAspectRatio;

  if (item.variant === 'hero') {
    return Math.max(estimatedHeight, 1.08);
  }

  if (item.type === 'reel') {
    return Math.max(estimatedHeight, 0.92);
  }

  return estimatedHeight;
};

const placeExploreItem = (columnHeights: number[], item: ExploreItem) => {
  const nextColumnHeights = [...columnHeights];
  const itemHeight = getItemHeightUnits(item);

  if (item.span > 1) {
    const nextHeight = Math.max(...nextColumnHeights) + itemHeight;

    return Array(EXPLORE_COLUMN_COUNT).fill(nextHeight);
  }

  const shortestColumnIndex =
    nextColumnHeights[0] <= nextColumnHeights[1] ? 0 : 1;
  nextColumnHeights[shortestColumnIndex] += itemHeight;

  return nextColumnHeights;
};

const computeExploreColumnHeights = (items: ExploreItem[]) =>
  items.reduce(
    (columnHeights, item) => placeExploreItem(columnHeights, item),
    Array(EXPLORE_COLUMN_COUNT).fill(0) as number[],
  );

const getBestBalancingCandidateIndex = (
  items: ExploreItem[],
  columnHeights: number[],
) => {
  const currentDelta = Math.abs(columnHeights[0] - columnHeights[1]);
  let bestIndex = -1;
  let bestDelta = currentDelta;

  for (
    let index = 0;
    index < items.length && index < HERO_LOOKAHEAD_LIMIT;
    index += 1
  ) {
    const candidate = items[index];

    if (!candidate || candidate.span !== 1) {
      continue;
    }

    const nextColumnHeights = placeExploreItem(columnHeights, candidate);
    const nextDelta = Math.abs(nextColumnHeights[0] - nextColumnHeights[1]);

    if (nextDelta < bestDelta) {
      bestDelta = nextDelta;
      bestIndex = index;
    }
  }

  return bestIndex;
};

const packExploreItems = (
  items: ExploreItem[],
  initialColumnHeights?: number[],
) => {
  const remainingItems = [...items];
  const packedItems: ExploreItem[] = [];
  let columnHeights =
    initialColumnHeights && initialColumnHeights.length === EXPLORE_COLUMN_COUNT
      ? [...initialColumnHeights]
      : Array(EXPLORE_COLUMN_COUNT).fill(0);

  while (remainingItems.length > 0) {
    const nextItem = remainingItems.shift();

    if (!nextItem) {
      break;
    }

    if (nextItem.span > 1) {
      while (
        Math.abs(columnHeights[0] - columnHeights[1]) > HERO_BALANCE_THRESHOLD
      ) {
        const balancingCandidateIndex = getBestBalancingCandidateIndex(
          remainingItems,
          columnHeights,
        );

        if (balancingCandidateIndex < 0) {
          break;
        }

        const [balancingCandidate] = remainingItems.splice(
          balancingCandidateIndex,
          1,
        );

        if (!balancingCandidate) {
          break;
        }

        packedItems.push(balancingCandidate);
        columnHeights = placeExploreItem(columnHeights, balancingCandidate);
      }
    }

    packedItems.push(nextItem);
    columnHeights = placeExploreItem(columnHeights, nextItem);
  }

  return packedItems;
};

const parseReelsPayload = (
  payload: unknown,
): {hasMore: boolean; reels: Reel[]} => {
  const response = payload as
    | {data?: unknown; pagination?: {hasMore?: boolean}}
    | Reel[]
    | null
    | undefined;

  if (Array.isArray(response)) {
    const reels = (response as Reel[]).filter(isPlayableReel);
    return {
      hasMore: reels.length >= EXPLORE_REEL_BATCH_SIZE,
      reels,
    };
  }

  const reels = Array.isArray(response?.data)
    ? (response.data as Reel[]).filter(isPlayableReel)
    : [];

  return {
    hasMore:
      typeof response?.pagination?.hasMore === 'boolean'
        ? response.pagination.hasMore
        : reels.length >= EXPLORE_REEL_BATCH_SIZE,
    reels,
  };
};

export const useExploreController = () => {
  const [items, setItems] = useState<ExploreItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [paginationError, setPaginationError] = useState<string | null>(null);

  const isMountedRef = useRef(true);
  const requestIdRef = useRef(0);
  const seenContentIdsRef = useRef<Set<string>>(new Set());
  const itemCountRef = useRef(0);
  const itemsRef = useRef<ExploreItem[]>([]);
  const paginationStateRef = useRef<ExplorePaginationState>(
    createInitialPaginationState(),
  );
  const refreshSeedRef = useRef(hashString(String(Date.now())));

  useEffect(() => {
    itemCountRef.current = items.length;
    itemsRef.current = items;
  }, [items]);

  const fetchExplore = useCallback(
    async ({
      reset,
      refresh,
    }: {
      reset?: boolean;
      refresh?: boolean;
    }) => {
      const currentPagination = reset
        ? createInitialPaginationState()
        : paginationStateRef.current;

      if (!reset && !currentPagination.hasMorePosts && !currentPagination.hasMoreReels) {
        return;
      }

      const requestId = ++requestIdRef.current;

      if (reset) {
        setError(null);
        setPaginationError(null);

        if (refresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }
      } else {
        setPaginationError(null);
        setLoadingMore(true);
      }

      if (reset) {
        refreshSeedRef.current = hashString(`${Date.now()}:${requestId}`);
      }

      try {
        const [postsResponse, reelsResponse] = await Promise.all([
          currentPagination.hasMorePosts
            ? feedApi.getPosts(currentPagination.postCursor, EXPLORE_POST_BATCH_SIZE)
            : Promise.resolve({nextCursor: null, posts: [] as Post[]}),
          currentPagination.hasMoreReels
            ? reelsApi.getFeed(currentPagination.reelPage, EXPLORE_REEL_BATCH_SIZE)
            : Promise.resolve({data: [] as Reel[], pagination: {hasMore: false}}),
        ]);

        if (!isMountedRef.current || requestId !== requestIdRef.current) {
          return;
        }

        const {reels, hasMore} = parseReelsPayload(reelsResponse);
        const nextSeenIds = reset
          ? new Set<string>()
          : new Set(seenContentIdsRef.current);
        const reelIdSet = new Set(reels.map(reel => reel.id));
        const nextPosts = postsResponse.posts.filter(post => {
          if (post.isActive === false) {
            return false;
          }

          if (reelIdSet.has(post.id)) {
            return false;
          }

          if (nextSeenIds.has(post.id)) {
            return false;
          }

          nextSeenIds.add(post.id);
          return true;
        });
        const nextReels = reels.filter(reel => {
          if (nextSeenIds.has(reel.id)) {
            return false;
          }

          nextSeenIds.add(reel.id);
          return true;
        });

        const mixedItems = mixExploreItems({
          posts: nextPosts,
          reels: nextReels,
          refreshSeed: refreshSeedRef.current + (reset ? 0 : itemCountRef.current),
        });
        const packedItems = reset
          ? packExploreItems(mixedItems)
          : packExploreItems(
              mixedItems,
              computeExploreColumnHeights(itemsRef.current),
            );

        seenContentIdsRef.current = nextSeenIds;
        paginationStateRef.current = {
          hasMorePosts: Boolean(postsResponse.nextCursor),
          hasMoreReels: hasMore,
          postCursor: postsResponse.nextCursor,
          reelPage: currentPagination.reelPage + (currentPagination.hasMoreReels ? 1 : 0),
        };

        startTransition(() => {
          setItems(currentItems =>
            reset ? packedItems : [...currentItems, ...packedItems],
          );
        });
      } catch (fetchError) {
        if (!isMountedRef.current || requestId !== requestIdRef.current) {
          return;
        }

        const message = getErrorMessage(fetchError);

        if (reset) {
          setItems(currentItems => (refresh ? currentItems : []));
          setError(message);
        } else {
          setPaginationError(message);
        }
      } finally {
        if (!isMountedRef.current || requestId !== requestIdRef.current) {
          return;
        }

        setLoading(false);
        setRefreshing(false);
        setLoadingMore(false);
      }
    },
    [],
  );

  useEffect(() => {
    void fetchExplore({reset: true});

    return () => {
      isMountedRef.current = false;
      requestIdRef.current += 1;
    };
  }, [fetchExplore]);

  const handleRefresh = useCallback(async () => {
    if (loading || loadingMore || refreshing) {
      return;
    }

    await fetchExplore({reset: true, refresh: true});
  }, [fetchExplore, loading, loadingMore, refreshing]);

  const handleLoadMore = useCallback(() => {
    if (loading || loadingMore || refreshing) {
      return;
    }

    void fetchExplore({reset: false});
  }, [fetchExplore, loading, loadingMore, refreshing]);

  const handleRetry = useCallback(() => {
    void fetchExplore({reset: true});
  }, [fetchExplore]);

  const handleRetryLoadMore = useCallback(() => {
    if (loading || loadingMore || refreshing) {
      return;
    }

    void fetchExplore({reset: false});
  }, [fetchExplore, loading, loadingMore, refreshing]);

  return {
    error,
    handleLoadMore,
    handleRefresh,
    handleRetry,
    handleRetryLoadMore,
    items,
    loading,
    loadingMore,
    paginationError,
    refreshing,
  };
};
