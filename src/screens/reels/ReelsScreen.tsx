import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import {
  View,
  FlatList,
  StatusBar,
  ActivityIndicator,
  Text,
  TouchableOpacity,
  Modal,
  Image,
  Animated,
  PanResponder,
  InteractionManager,
} from 'react-native';
import auth from '@react-native-firebase/auth';
import {
  StackActions,
  useIsFocused,
  useRoute,
  type RouteProp,
  useNavigation,
} from '@react-navigation/native';
import { ShareContentModal } from '../../components/common/ShareContentModal';
import Svg, { Path } from 'react-native-svg';
import { REELS_PAGE_SIZE, isPlayableReel, useReelsStore, Reel } from '../../store/reelsStore';
import { useFeedStore } from '../../store/feedStore';
import { reelsApi } from '../../api/reelsApi';
import { PostCommentsModal } from '../../components/feed/PostCommentsModal';
import { ReelPlayer } from '../../components/reels/ReelPlayer';
import { ReelActions } from '../../components/reels/ReelActions';
import { REEL_HEIGHT, SHEET_DISMISS_DISTANCE, styles } from './ReelsScreen.styles';
import { type RootStackParamList } from '../../navigation/RootNavigator';
import { type NativeStackNavigationProp } from '@react-navigation/native-stack';
import { type Post } from '../../types';
import { type ReelsRouteParams } from '../../navigation/routeParams';
import {
  resolveFriendshipState,
  sendFriendRequest,
  type FriendshipState,
} from '../../services/friends';
import { getCachedProfile } from '../../services/profile';

interface ShareUser {
  id: string;
  displayName?: string;
  email?: string;
  photoURL?: string;
}

interface ReelComment {
  id: string;
  text: string;
  parentId?: string | null;
  repliesCount?: number;
  replies?: ReelComment[];
  author?: {
    id?: string;
    displayName?: string;
    email?: string;
    photoURL?: string;
  } | null;
}

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;
type ReelsRouteProp = RouteProp<{ Reels: ReelsRouteParams }, 'Reels'>;

const BackIcon = () => (
  <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
    <Path
      d="M15 18l-6-6 6-6"
      stroke="#ffffff"
      strokeWidth={2.1}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const getResponseData = (response: any) => response?.data ?? response;

const getLikeSummary = (response: any) => getResponseData(response)?.likeSummary;

const getTotalLikes = (summary: any, fallback: number) =>
  typeof summary?.total === 'number' ? summary.total : fallback;

const getLikedByCurrentUser = (summary: any, fallback: boolean) =>
  typeof summary?.likedByCurrentUser === 'boolean' ? summary.likedByCurrentUser : fallback;

const getCommentsPayload = (response: any) => {
  const data = getResponseData(response);

  return {
    items: Array.isArray(data?.items) ? data.items : [],
    total: typeof data?.total === 'number' ? data.total : Array.isArray(data?.items) ? data.items.length : 0,
  };
};

const getReelItems = (response: any): Reel[] => {
  const data = getResponseData(response);

  if (Array.isArray(data)) {
    return data;
  }

  if (Array.isArray(data?.data)) {
    return data.data;
  }

  if (Array.isArray(data?.items)) {
    return data.items;
  }

  if (Array.isArray(data?.posts)) {
    return data.posts;
  }

  return [];
};

const getAuthorName = (comment: ReelComment) =>
  comment.author?.displayName || comment.author?.email || 'User';

const flattenComments = (comments: ReelComment[]) =>
  comments.flatMap((comment) => [
    comment,
    ...(comment.replies || []),
  ]);

const getLikedByText = (reel: Reel) => {
  const total = reel.likeSummary?.total ?? reel.likesCount ?? 0;
  const names = reel.likeSummary?.likedUserNames?.filter(Boolean) || [];

  if (total <= 0) {
    return 'No likes yet';
  }

  if (names.length > 0) {
    const firstNames = names.slice(0, 2).join(', ');
    const otherCount = Math.max(0, total - names.length);
    return otherCount > 0 ? `Liked by ${firstNames} and ${otherCount} others` : `Liked by ${firstNames}`;
  }

  return `${total} ${total === 1 ? 'like' : 'likes'}`;
};

const reelToPost = (reel: Reel): Post => {
  const rawReel = reel as Reel & {
    userId?: string;
    firebaseUid?: string;
  };

  return {
    id: reel.id,
    user: {
      id: reel.author?.id || rawReel.userId || '',
      firebaseUid: reel.author?.firebaseUid || rawReel.firebaseUid,
      username: reel.author?.displayName || 'User',
      displayName: reel.author?.displayName || 'User',
      avatarUrl: reel.author?.photoURL || '',
    },
    postType: 'video',
    mediaUrl: reel.mediaUrl,
    mediaType: 'video',
    thumbnailUrl: reel.thumbnailUrl,
    imageUrl: reel.thumbnailUrl,
    caption: reel.caption || '',
    likesCount: reel.likesCount ?? 0,
    commentsCount: reel.commentsCount ?? 0,
    savesCount: 0,
    sharesCount: reel.sharesCount ?? 0,
    isLiked: reel.isLiked ?? false,
    isBookmarked: false,
    createdAt: '',
    privacy: 'public',
  };
};

const getReelUpdatesFromPost = (post: Post): Partial<Reel> => ({
  caption: post.caption,
  likesCount: post.likesCount,
  commentsCount: post.commentsCount,
  sharesCount: post.sharesCount,
  isLiked: post.isLiked,
  mediaUrl: post.mediaUrl || post.imageUrl || '',
  thumbnailUrl: post.thumbnailUrl,
});

const buildSharedReelPreview = (params: ReelsRouteParams) => {
  if (params?.source !== 'shared' || !params.sharedReel?.videoUrl) {
    return null;
  }

  return {
    id: `shared-${params.sharedReel.postId || params.sharedReel.senderId || params.sharedReel.videoUrl}`,
    mediaUrl: params.sharedReel.videoUrl,
    thumbnailUrl: params.sharedReel.thumbnailUrl,
    mediaType: 'video',
    caption: '',
    likesCount: 0,
    commentsCount: 0,
    savesCount: 0,
    sharesCount: 0,
    isLiked: false,
    isFollowing: false,
    isBookmarked: false,
    author: {
      id: params.sharedReel.senderId || '',
      displayName: params.sharedReel.senderName,
      photoURL: '',
      firebaseUid: '',
    },
  } satisfies Reel;
};

export const ReelsScreen = () => {
  const isFocused = useIsFocused();
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<ReelsRouteProp>();
  const listRef = useRef<FlatList<Reel>>(null);
  const currentFirebaseUid = auth().currentUser?.uid || '';
  const sharedReelPreview = useMemo(
    () => buildSharedReelPreview(route.params),
    [route.params],
  );
  const focusReelId = route.params?.focusReelId;
  const {
    reels,
    setReels,
    appendReels,
    isLoading,
    setLoading,
    error,
    setError,
    hasMore,
    page,
    updateReel,
  } = useReelsStore();

  // ─── Cross-screen like sync ─────────────────────────────────────────────
  // feedStore.syncedPostsById is the single source of truth for like state
  // across Feed, Profile, Search and now Reels.
  const syncedPostsById = useFeedStore(state => state.syncedPostsById);
  const syncPostState   = useFeedStore(state => state.syncPostState);

  // Derive a view of reels with the synced like state applied so that likes
  // made on the Home feed (or any other screen) are immediately visible here.
  const resolvedReels = useMemo(
    () =>
      reels.map(reel => {
        const synced = syncedPostsById[reel.id];
        if (!synced) return reel;
        return {
          ...reel,
          ...(synced.isLiked    !== undefined && { isLiked:    synced.isLiked }),
          ...(synced.likesCount !== undefined && { likesCount: synced.likesCount }),
        };
      }),
    [reels, syncedPostsById],
  );

  const [viewableIndex, setViewableIndex] = useState(0);
  const [activeCommentReelId, setActiveCommentReelId] = useState<string | null>(null);
  const [commentsByReel, setCommentsByReel] = useState<Record<string, ReelComment[]>>({});
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [activeShareReelId, setActiveShareReelId] = useState<string | null>(null);
  const [activeDetailsReelId, setActiveDetailsReelId] = useState<string | null>(null);
  const [friendshipStateByAuthorId, setFriendshipStateByAuthorId] = useState<Record<string, FriendshipState>>({});
  const [processingFriendIds, setProcessingFriendIds] = useState<Record<string, boolean>>({});
  const [pendingProfileTarget, setPendingProfileTarget] = useState<{
    userId?: string;
    firebaseUid?: string;
    displayName?: string;
    isSelf: boolean;
  } | null>(null);
  const shareSheetY = useRef(new Animated.Value(0)).current;
  const isClosingShareRef = useRef(false);
  const isFetchingRef = useRef(false);
  const isNavigatingToProfileRef = useRef(false);
  const flatListRef = useRef<FlatList>(null);

  const displayReels = useMemo(
    () => (sharedReelPreview ? [sharedReelPreview, ...resolvedReels] : resolvedReels),
    [resolvedReels, sharedReelPreview],
  );

  useEffect(() => {
    if (!focusReelId || sharedReelPreview || resolvedReels.length === 0) {
      return;
    }

    const targetIndex = resolvedReels.findIndex((reel) => reel.id === focusReelId);

    if (targetIndex < 0) {
      return;
    }

    requestAnimationFrame(() => {
      listRef.current?.scrollToIndex({ index: targetIndex, animated: false });
      setViewableIndex(targetIndex);
    });
  }, [focusReelId, resolvedReels]);

  // ─── Fetch reels logic ──────────────────────────────────────────────────
  const fetchReels = useCallback(
    async (isInitial = false) => {
      if (isFetchingRef.current) return;
      if (!isInitial && !hasMore) return;

      isFetchingRef.current = true;
      setLoading(true);
      if (isInitial) setError(null);

      try {
        const targetPage = isInitial ? 1 : page;
        const response = await reelsApi.getFeed(targetPage, REELS_PAGE_SIZE);

        const playableReels = getReelItems(response).filter(isPlayableReel);

        if (playableReels.length > 0) {
          if (isInitial) {
            setReels(playableReels);
          } else {
            appendReels(playableReels);
          }
        } else if (isInitial && reels.length === 0) {
          setError('No reels available at the moment.');
        }
      } catch (err: any) {
        if (isInitial || reels.length === 0) {
          setError(err.message || 'Unable to connect to server');
        }
      } finally {
        setLoading(false);
        isFetchingRef.current = false;
      }
    },
    [hasMore, page, setReels, appendReels, setLoading, setError, reels.length],
  );

  useEffect(() => {
    if (reels.length === 0) {
      fetchReels(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reels.length]);

  const refreshReelsFromTop = useCallback(() => {
    listRef.current?.scrollToOffset({offset: 0, animated: true});
    setViewableIndex(0);
    void fetchReels(true);
  }, [fetchReels]);

  useEffect(() => {
    const unsubscribe = navigation.addListener('tabPress' as never, () => {
      if (!isFocused) {
        return;
      }

      refreshReelsFromTop();
    });

    return unsubscribe;
  }, [isFocused, navigation, refreshReelsFromTop]);

  const onViewableItemsChanged = useRef(({ viewableItems }: any) => {
    if (viewableItems.length > 0) {
      setViewableIndex(viewableItems[0].index ?? 0);
    }
  }).current;

  const viewabilityConfig = useMemo(() => ({
    itemVisiblePercentThreshold: 50,
  }), []);
  const activeVisibleReel = displayReels[viewableIndex];
  const activeVisibleReelId = activeVisibleReel?.id;
  const activeVisibleReelIsLiked = activeVisibleReel?.isLiked ?? false;
  const activeVisibleReelLikes = activeVisibleReel?.likesCount ?? 0;
  const isSharedPreviewVisible = Boolean(
    sharedReelPreview && activeVisibleReel?.id === sharedReelPreview.id,
  );
  const activeVisibleReelFallbackRef = useRef({
    isLiked: activeVisibleReelIsLiked,
    likesCount: activeVisibleReelLikes,
  });

  useEffect(() => {
    activeVisibleReelFallbackRef.current = {
      isLiked: activeVisibleReelIsLiked,
      likesCount: activeVisibleReelLikes,
    };
  }, [activeVisibleReelIsLiked, activeVisibleReelLikes]);

  // ─── Interaction Handlers ───────────────────────────────────────────────
  const applyLikeResult = useCallback((reelId: string, response: any, fallbackLiked: boolean, fallbackLikes: number) => {
    const summary   = getLikeSummary(response);
    const nextLiked = getLikedByCurrentUser(summary, fallbackLiked);
    const nextLikes = getTotalLikes(summary, fallbackLikes);
    updateReel(reelId, { isLiked: nextLiked, likesCount: nextLikes, likeSummary: summary });
    // Write back so Feed / Profile / Search see the correct state too.
    syncPostState(reelId, { isLiked: nextLiked, likesCount: nextLikes });
  }, [updateReel, syncPostState]);

  const refreshReelLikes = useCallback(async (reelId: string, fallbackLiked: boolean, fallbackLikes: number) => {
    try {
      const response = await reelsApi.getReelLikes(reelId);
      applyLikeResult(reelId, response, fallbackLiked, fallbackLikes);
    } catch {
      // Keep the current feed counts if likes cannot be refreshed.
    }
  }, [applyLikeResult]);

  const syncFriendshipState = useCallback(async (authorId: string) => {
    if (!authorId) {
      return;
    }

    try {
      const nextState = await resolveFriendshipState(authorId);
      setFriendshipStateByAuthorId(current => ({
        ...current,
        [authorId]: nextState,
      }));
    } catch {
      // Keep the last known button state if the refresh fails.
    }
  }, []);

  useEffect(() => {
    if (activeVisibleReelId && !isSharedPreviewVisible) {
      refreshReelLikes(
        activeVisibleReelId,
        activeVisibleReelFallbackRef.current.isLiked,
        activeVisibleReelFallbackRef.current.likesCount,
      );
    }
  }, [activeVisibleReelId, isSharedPreviewVisible, refreshReelLikes]);

  useEffect(() => {
    const activeAuthorId = activeVisibleReel?.author?.id;

    if (!isFocused || !activeAuthorId || isSharedPreviewVisible) {
      return;
    }

    void syncFriendshipState(activeAuthorId);
  }, [activeVisibleReel?.author?.id, isFocused, isSharedPreviewVisible, syncFriendshipState]);

  useEffect(() => {
    if (activeVisibleReelId) {
      refreshReelLikes(activeVisibleReelId, activeVisibleReelIsLiked, activeVisibleReelLikes);
    }
    // Intentionally exclude like-state deps: including them causes an infinite
    // re-fetch loop (applyLikeResult → updateReel → state change → effect fires again).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeVisibleReelId, refreshReelLikes]);

  const handleLike = useCallback(async (reelId: string, isLiked: boolean, currentLikes: number) => {
    const nextLiked = !isLiked;
    const nextLikes = nextLiked ? currentLikes + 1 : Math.max(0, currentLikes - 1);

    // Optimistic update — also write to feedStore so Feed/Profile see it immediately.
    updateReel(reelId, { isLiked: nextLiked, likesCount: nextLikes });
    syncPostState(reelId, { isLiked: nextLiked, likesCount: nextLikes });

    try {
      const response = nextLiked
        ? await reelsApi.likeReel(reelId)
        : await reelsApi.unlikeReel(reelId);
      applyLikeResult(reelId, response, nextLiked, nextLikes);
    } catch {
      // Rollback on both stores.
      updateReel(reelId, { isLiked, likesCount: currentLikes });
      syncPostState(reelId, { isLiked, likesCount: currentLikes });
    }
  }, [applyLikeResult, updateReel, syncPostState]);

  const handleDoubleTapLike = useCallback(async (reel: Reel) => {
    if (reel.isLiked) {
      return;
    }

    const currentLikes = reel.likesCount ?? 0;
    const nextLikes = currentLikes + 1;
    updateReel(reel.id, { isLiked: true, likesCount: nextLikes });
    syncPostState(reel.id, { isLiked: true, likesCount: nextLikes });

    try {
      const response = await reelsApi.likeReel(reel.id);
      applyLikeResult(reel.id, response, true, nextLikes);
    } catch {
      updateReel(reel.id, { isLiked: false, likesCount: currentLikes });
      syncPostState(reel.id, { isLiked: false, likesCount: currentLikes });
    }
  }, [applyLikeResult, updateReel, syncPostState]);

  const handleFollow = useCallback(async (userId: string | undefined, reelId: string) => {
    if (!userId) return;

    const currentState = friendshipStateByAuthorId[userId];
    if (currentState?.state === 'friends' || currentState?.state === 'outgoing_pending') {
      return;
    }

    setProcessingFriendIds(current => ({
      ...current,
      [reelId]: true,
    }));

    try {
      const request = await sendFriendRequest(userId);

      setFriendshipStateByAuthorId(current => ({
        ...current,
        [userId]:
          request.status === 'accepted'
            ? {state: 'friends'}
            : {state: 'outgoing_pending', requestId: request.id},
      }));
    } catch {
      await syncFriendshipState(userId);
    } finally {
      setProcessingFriendIds(current => {
        const next = {...current};
        delete next[reelId];
        return next;
      });
    }
  }, [friendshipStateByAuthorId, syncFriendshipState]);

  const closeComments = useCallback(() => {
    setActiveCommentReelId(null);
  }, []);



  const fetchComments = useCallback(async (reelId: string) => {
    setCommentsLoading(true);

    try {
      const response = await reelsApi.getReelComments(reelId);
      const payload = getCommentsPayload(response);
      const commentsWithReplies = await Promise.all(
        payload.items.map(async (comment: ReelComment) => {
          if (!comment.id || !comment.repliesCount) {
            return { ...comment, replies: comment.replies || [] };
          }

          try {
            const repliesResponse = await reelsApi.getCommentReplies(comment.id);
            const repliesPayload = getCommentsPayload(repliesResponse);
            return { ...comment, replies: repliesPayload.items };
          } catch {
            return { ...comment, replies: comment.replies || [] };
          }
        }),
      );

      setCommentsByReel((prev) => ({
        ...prev,
        [reelId]: commentsWithReplies,
      }));
      updateReel(reelId, { commentsCount: payload.total });
    } catch {
      setCommentsByReel((prev) => ({
        ...prev,
        [reelId]: prev[reelId] || [],
      }));
    } finally {
      setCommentsLoading(false);
    }
  }, [updateReel]);

  const handleSave = useCallback(async (reelId: string, isBookmarked: boolean, currentSaves: number) => {
    const nextBookmarked = !isBookmarked;
    const nextSaves = nextBookmarked
      ? currentSaves + 1
      : Math.max(0, currentSaves - 1);

    updateReel(reelId, {
      isBookmarked: nextBookmarked,
      savesCount: nextSaves,
    });

    try {
      const result = await reelsApi.saveReel(reelId);
      const payload = getResponseData(result);
      updateReel(reelId, {
        isBookmarked: typeof payload?.isBookmarked === 'boolean' ? payload.isBookmarked : nextBookmarked,
        savesCount: typeof payload?.savesCount === 'number' ? payload.savesCount : nextSaves,
      });
    } catch {
      updateReel(reelId, {
        isBookmarked,
        savesCount: currentSaves,
      });
    }
  }, [updateReel]);

  const handleNavigateBack = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
      return;
    }

    navigation.navigate('MainTabs');
  }, [navigation]);

  const openAuthorProfile = useCallback((reel: Reel) => {
    if (isNavigatingToProfileRef.current) {
      return;
    }

    const post = reelToPost(reel);
    const targetFirebaseUid = post.user?.firebaseUid;

    if (
      targetFirebaseUid &&
      currentFirebaseUid &&
      targetFirebaseUid === currentFirebaseUid
    ) {
      isNavigatingToProfileRef.current = true;
      setPendingProfileTarget({
        isSelf: true,
      });
      return;
    }

    if (!post.user?.id && !targetFirebaseUid) {
      return;
    }

    isNavigatingToProfileRef.current = true;
    setPendingProfileTarget({
      userId: post.user?.id,
      firebaseUid: targetFirebaseUid,
      displayName: post.user?.displayName || post.user?.username,
      isSelf: false,
    });
  }, [currentFirebaseUid, navigation]);

  useEffect(() => {
    if (!pendingProfileTarget) {
      return;
    }

    const rootNavigation = navigation.getParent<NativeStackNavigationProp<RootStackParamList>>();
    const interactionTask = InteractionManager.runAfterInteractions(() => {
      requestAnimationFrame(() => {
        if (pendingProfileTarget.isSelf) {
          (rootNavigation || navigation).navigate('Profile');
          return;
        }

        if (rootNavigation) {
          rootNavigation.dispatch(
            StackActions.push('UserProfile', {
              userId: pendingProfileTarget.userId,
              firebaseUid: pendingProfileTarget.firebaseUid,
              displayName: pendingProfileTarget.displayName,
            }),
          );
          return;
        }

        navigation.navigate('UserProfile', {
          userId: pendingProfileTarget.userId,
          firebaseUid: pendingProfileTarget.firebaseUid,
          displayName: pendingProfileTarget.displayName,
        });
      });
    });

    return () => {
      interactionTask.cancel();
    };
  }, [navigation, pendingProfileTarget]);

  useEffect(() => {
    if (isFocused || !pendingProfileTarget) {
      return;
    }

    setPendingProfileTarget(null);
    isNavigatingToProfileRef.current = false;
  }, [isFocused, pendingProfileTarget]);

  const openComments = useCallback((reelId: string) => {
    setActiveCommentReelId(reelId);
  }, []);

  const openRelatedDetails = useCallback((reelId: string) => {
    setActiveDetailsReelId(reelId);
    if (!commentsByReel[reelId]) {
      fetchComments(reelId);
    }
  }, [commentsByReel, fetchComments]);

  const activeShareReel = useMemo(() =>
    resolvedReels.find(r => r.id === activeShareReelId) || null
  , [resolvedReels, activeShareReelId]);


  const renderItem = useCallback(
    ({ item, index }: { item: Reel; index: number }) => {
      const shouldSuspendPlayback = pendingProfileTarget !== null;
      const isVisible = !shouldSuspendPlayback && isFocused && index === viewableIndex;
      const shouldPreload = !shouldSuspendPlayback && isFocused && Math.abs(index - viewableIndex) <= 4;
      const isSharedPreviewItem = Boolean(sharedReelPreview && item.id === sharedReelPreview.id);
      const authorFirebaseUid = item.author?.firebaseUid;
      const isOwnReel = Boolean(
        currentFirebaseUid && authorFirebaseUid && currentFirebaseUid === authorFirebaseUid,
      );
      const activeFriendshipState = item.author?.id ? friendshipStateByAuthorId[item.author.id] : undefined;
      const followButtonLabel =
        activeFriendshipState?.state === 'friends'
          ? 'Friend'
          : activeFriendshipState?.state === 'outgoing_pending' || activeFriendshipState?.state === 'incoming_pending'
            ? 'Requested'
            : 'Add Friend';
      const followButtonDisabled =
        activeFriendshipState?.state === 'friends' ||
        activeFriendshipState?.state === 'outgoing_pending' ||
        activeFriendshipState?.state === 'incoming_pending' ||
        Boolean(processingFriendIds[item.id]);

      if (isSharedPreviewItem) {
        return (
          <View style={styles.reelContainer}>
            <View style={styles.videoFrame}>
              <ReelPlayer
                url={item.mediaUrl}
                thumbnailUrl={item.thumbnailUrl}
                isVisible={isVisible}
                shouldPreload={shouldPreload}
              />
              <View style={styles.sharedReelOverlay}>
                <Text style={styles.sharedSenderName} numberOfLines={1}>
                  {item.author?.displayName || 'User'}
                </Text>
              </View>
            </View>
          </View>
        );
      }

      return (
        <View style={styles.reelContainer}>
          <View style={styles.videoFrame}>
            <ReelPlayer
              url={item.mediaUrl}
              thumbnailUrl={item.thumbnailUrl}
              isVisible={isVisible}
              shouldPreload={shouldPreload}
              onDoubleTap={() => handleDoubleTapLike(item)}
            />
          </View>
          <ReelActions
            likes={item.likesCount ?? 0}
            comments={item.commentsCount ?? commentsByReel[item.id]?.length ?? 0}
            isLiked={item.isLiked}
            isBookmarked={item.isBookmarked}
            authorName={item.author?.displayName || 'User'}
            authorAvatar={item.author?.photoURL || ''}
            caption={item.caption || ''}
            likedByText={getLikedByText(item)}
            showFollowButton={!isOwnReel}
            followButtonLabel={followButtonLabel}
            followButtonDisabled={followButtonDisabled}
            onLike={() => handleLike(item.id, item.isLiked, item.likesCount)}
            onComment={() => openComments(item.id)}
            onSave={() => handleSave(item.id, item.isBookmarked, item.savesCount ?? 0)}
            onShare={() => setActiveShareReelId(item.id)}
            onFollow={() => void handleFollow(item.author?.id, item.id)}
            onAuthorPress={() => openAuthorProfile(item)}
            onCaptionPress={() => openRelatedDetails(item.id)}
          />
        </View>
      );
    },
    [commentsByReel, currentFirebaseUid, friendshipStateByAuthorId, handleDoubleTapLike, handleFollow, handleLike, isFocused, openAuthorProfile, openComments, openRelatedDetails, pendingProfileTarget, processingFriendIds, sharedReelPreview, viewableIndex]
  );

  const getItemLayout = useCallback(
    (_: any, index: number) => ({
      length: REEL_HEIGHT,
      offset: REEL_HEIGHT * index,
      index,
    }),
    [],
  );


  const activeCommentReel = activeCommentReelId
    ? resolvedReels.find((reel) => reel.id === activeCommentReelId)
    : null;
  const activeCommentPost = activeCommentReel ? reelToPost(activeCommentReel) : null;
  const activeDetailsReel = activeDetailsReelId
    ? resolvedReels.find((reel) => reel.id === activeDetailsReelId)
    : null;
  const activeDetailsComments = activeDetailsReelId ? commentsByReel[activeDetailsReelId] || [] : [];
  const activeDetailsFlatComments = flattenComments(activeDetailsComments);
  const handleCommentPostUpdate = useCallback(
    (postId: string, updater: (post: Post) => Post) => {
      const sourceReel = resolvedReels.find((reel) => reel.id === postId);

      if (!sourceReel) {
        return;
      }

      const updatedPost = updater(reelToPost(sourceReel));
      updateReel(postId, getReelUpdatesFromPost(updatedPost));
      syncPostState(postId, {
        isLiked:      updatedPost.isLiked,
        likesCount:   updatedPost.likesCount,
        commentsCount: updatedPost.commentsCount,
      });
    },
    [resolvedReels, updateReel, syncPostState],
  );



  // ─── Loading / Error / Empty States ──────────────────────────────────────
  if (isLoading && displayReels.length === 0) {
    return (
      <View style={[styles.container, styles.centered]}>
        <StatusBar barStyle="light-content" translucent />
        <ActivityIndicator size="large" color="#ffffff" />
        <Text style={styles.statusText}>Fetching Reels...</Text>
      </View>
    );
  }

  if (error && displayReels.length === 0) {
    return (
      <View style={[styles.container, styles.centered]}>
        <StatusBar barStyle="light-content" translucent />
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={() => fetchReels(true)}>
          <Text style={styles.retryText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      <TouchableOpacity
        style={styles.backButton}
        activeOpacity={0.78}
        onPress={handleNavigateBack}
      >
        <BackIcon />
      </TouchableOpacity>
      <FlatList
        ref={flatListRef}
        data={displayReels}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        pagingEnabled
        showsVerticalScrollIndicator={false}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        onEndReached={() => fetchReels(false)}
        onEndReachedThreshold={0.5}
        getItemLayout={getItemLayout}
        contentContainerStyle={displayReels.length === 0 ? styles.emptyListContent : undefined}
        removeClippedSubviews={false}
        maxToRenderPerBatch={8}
        windowSize={11}
        initialNumToRender={7}
        decelerationRate="fast"
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>No reels found. Try again later.</Text>
          </View>
        }
      />
      <PostCommentsModal
        visible={Boolean(activeCommentPost)}
        post={activeCommentPost}
        onClose={closeComments}
        onPostUpdate={handleCommentPostUpdate}
      />
      <ShareContentModal
        visible={Boolean(activeShareReelId)}
        contentType="reel"
        postId={activeShareReelId || ''}
        thumbnailUrl={activeShareReel?.thumbnailUrl || ''}
        mediaUrl={activeShareReel?.mediaUrl || ''}
        caption={activeShareReel?.caption || ''}
        authorName={activeShareReel?.author?.displayName || ''}
        authorAvatar={activeShareReel?.author?.photoURL || ''}
        authorId={activeShareReel?.author?.id || ''}
        onClose={() => setActiveShareReelId(null)}
        onShareComplete={(newCount) => {
          if (activeShareReelId) {
            updateReel(activeShareReelId, { sharesCount: newCount });
          }
        }}
      />

      <Modal
        visible={!!activeDetailsReelId}
        transparent
        animationType="slide"
        onRequestClose={() => setActiveDetailsReelId(null)}
      >
        <View style={styles.modalBackdrop}>
          <TouchableOpacity
            style={styles.backdropPressArea}
            activeOpacity={1}
            onPress={() => setActiveDetailsReelId(null)}
          />
          <View style={styles.sheet}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>
              {activeDetailsReel?.author?.displayName || 'Reel details'}
            </Text>
            <FlatList
              data={activeDetailsFlatComments}
              keyExtractor={(item, index) => item.id || `${item.text}-${index}`}
              ListHeaderComponent={
                <>
                  {activeDetailsReel?.caption ? (
                    <View style={styles.relatedSection}>
                      <Text style={styles.relatedSectionTitle}>Caption</Text>
                      <Text style={styles.relatedCaption}>{activeDetailsReel.caption}</Text>
                    </View>
                  ) : null}
                  <Text style={styles.relatedSectionTitle}>Comments</Text>
                </>
              }
              renderItem={({ item }) => (
                <View style={styles.commentThread}>
                  <Text style={styles.commentAuthor}>{getAuthorName(item)}</Text>
                  <Text style={styles.relatedCommentText}>{item.text}</Text>
                </View>
              )}
              ListEmptyComponent={
                <Text style={styles.sheetEmptyText}>
                  {commentsLoading ? 'Loading comments...' : 'No comments available.'}
                </Text>
              }
            />
          </View>
        </View>
      </Modal>
    </View>
  );
};

