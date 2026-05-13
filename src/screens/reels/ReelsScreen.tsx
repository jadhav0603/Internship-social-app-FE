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
} from 'react-native';
import auth from '@react-native-firebase/auth';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import { useRoute, type RouteProp } from '@react-navigation/native';
import Svg, { Path } from 'react-native-svg';
import { REELS_PAGE_SIZE, isPlayableReel, useReelsStore, Reel } from '../../store/reelsStore';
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

const reelToPost = (reel: Reel): Post => ({
  id: reel.id,
  user: {
    id: reel.author?.id || '',
    firebaseUid: reel.author?.firebaseUid,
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
});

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

  const [viewableIndex, setViewableIndex] = useState(0);
  const [activeCommentReelId, setActiveCommentReelId] = useState<string | null>(null);
  const [commentsByReel, setCommentsByReel] = useState<Record<string, ReelComment[]>>({});
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [activeShareReelId, setActiveShareReelId] = useState<string | null>(null);
  const [shareUsers, setShareUsers] = useState<ShareUser[]>([]);
  const [shareLoading, setShareLoading] = useState(false);
  const [sentUserIds, setSentUserIds] = useState<Record<string, boolean>>({});
  const [selectedShareUserIds, setSelectedShareUserIds] = useState<Record<string, boolean>>({});
  const [activeDetailsReelId, setActiveDetailsReelId] = useState<string | null>(null);
  const [friendshipStateByAuthorId, setFriendshipStateByAuthorId] = useState<Record<string, FriendshipState>>({});
  const [processingFriendIds, setProcessingFriendIds] = useState<Record<string, boolean>>({});
  const shareSheetY = useRef(new Animated.Value(0)).current;
  const isClosingShareRef = useRef(false);
  const isFetchingRef = useRef(false);
  const displayReels = useMemo(
    () => (sharedReelPreview ? [sharedReelPreview, ...reels] : reels),
    [reels, sharedReelPreview],
  );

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

        if (response && Array.isArray(response.data)) {
          const playableReels = response.data.filter(isPlayableReel);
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
  const isSharedPreviewVisible = Boolean(
    sharedReelPreview && activeVisibleReel?.id === sharedReelPreview.id,
  );
  const activeVisibleReelId = activeVisibleReel?.id;
  const activeVisibleReelIsLiked = activeVisibleReel?.isLiked ?? false;
  const activeVisibleReelLikes = activeVisibleReel?.likesCount ?? 0;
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
    const summary = getLikeSummary(response);
    updateReel(reelId, {
      isLiked: getLikedByCurrentUser(summary, fallbackLiked),
      likesCount: getTotalLikes(summary, fallbackLikes),
      likeSummary: summary,
    });
  }, [updateReel]);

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
    const activeAuthorId = activeVisibleReel?.author?.id;
    const activeState = activeAuthorId ? friendshipStateByAuthorId[activeAuthorId] : undefined;

    if (!isFocused || !activeAuthorId || isSharedPreviewVisible || activeState?.state !== 'outgoing_pending') {
      return;
    }

    const intervalId = setInterval(() => {
      void syncFriendshipState(activeAuthorId);
    }, 12000);

    return () => clearInterval(intervalId);
  }, [activeVisibleReel?.author?.id, friendshipStateByAuthorId, isFocused, isSharedPreviewVisible, syncFriendshipState]);

  const handleLike = useCallback(async (reelId: string, isLiked: boolean, currentLikes: number) => {
    const nextLiked = !isLiked;
    const nextLikes = nextLiked ? currentLikes + 1 : Math.max(0, currentLikes - 1);

    updateReel(reelId, {
      isLiked: nextLiked,
      likesCount: nextLikes,
    });

    try {
      const response = nextLiked
        ? await reelsApi.likeReel(reelId)
        : await reelsApi.unlikeReel(reelId);
      applyLikeResult(reelId, response, nextLiked, nextLikes);
    } catch {
      updateReel(reelId, { isLiked, likesCount: currentLikes });
    }
  }, [applyLikeResult, updateReel]);

  const handleDoubleTapLike = useCallback(async (reel: Reel) => {
    if (reel.isLiked) {
      return;
    }

    const currentLikes = reel.likesCount ?? 0;
    const nextLikes = currentLikes + 1;
    updateReel(reel.id, { isLiked: true, likesCount: nextLikes });

    try {
      const response = await reelsApi.likeReel(reel.id);
      applyLikeResult(reel.id, response, true, nextLikes);
    } catch {
      updateReel(reel.id, { isLiked: false, likesCount: currentLikes });
    }
  }, [applyLikeResult, updateReel]);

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

  const closeShareSheet = useCallback(() => {
    if (isClosingShareRef.current || !activeShareReelId) return;

    isClosingShareRef.current = true;
    shareSheetY.stopAnimation();
    setActiveShareReelId(null);
    shareSheetY.setValue(0);
  }, [activeShareReelId, shareSheetY]);

  const shareSheetPanResponder = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_, gestureState) =>
      gestureState.dy > 8 && Math.abs(gestureState.dy) > Math.abs(gestureState.dx),
    onPanResponderMove: (_, gestureState) => {
      if (gestureState.dy > 0) {
        shareSheetY.setValue(gestureState.dy);
      }
    },
    onPanResponderRelease: (_, gestureState) => {
      if (gestureState.dy > SHEET_DISMISS_DISTANCE || gestureState.vy > 0.8) {
        closeShareSheet();
        return;
      }

      Animated.spring(shareSheetY, {
        toValue: 0,
        useNativeDriver: true,
      }).start();
    },
  }), [closeShareSheet, shareSheetY]);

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
    const authorFirebaseUid = reel.author?.firebaseUid;
    const isOwnReel = Boolean(
      currentFirebaseUid && authorFirebaseUid && currentFirebaseUid === authorFirebaseUid,
    );

    if (isOwnReel) {
      navigation.navigate('Profile');
      return;
    }

    navigation.navigate('UserProfile', {
      userId: reel.author?.id,
      firebaseUid: authorFirebaseUid,
      displayName: reel.author?.displayName,
      source: 'internal',
    });
  }, [currentFirebaseUid, navigation]);

  const openComments = useCallback((reelId: string) => {
    setActiveCommentReelId(reelId);
  }, []);

  const openShareSheet = useCallback(async (reelId: string) => {
    isClosingShareRef.current = false;
    shareSheetY.setValue(0);
    setActiveShareReelId(reelId);
    setShareLoading(true);
    setSentUserIds({});
    setSelectedShareUserIds({});

    try {
      const users = await reelsApi.getShareUsers();
      setShareUsers(users);
    } catch {
      setShareUsers([]);
    } finally {
      setShareLoading(false);
    }
  }, [shareSheetY]);

  const toggleShareUser = useCallback((userId: string) => {
    setSelectedShareUserIds((prev) => ({
      ...prev,
      [userId]: !prev[userId],
    }));
  }, []);

  const handleSendShare = useCallback(async () => {
    if (!activeShareReelId) return;
    const senderId = getCachedProfile()?.id || '';
    const userIds = Object.entries(selectedShareUserIds)
      .filter(([, selected]) => selected)
      .map(([userId]) => userId);

    if (!senderId || userIds.length === 0) return;

    setSentUserIds((prev) => {
      const next = { ...prev };
      userIds.forEach((userId) => {
        next[userId] = true;
      });
      return next;
    });

    await reelsApi.shareReel(activeShareReelId, {
      senderId,
      receiverIds: userIds,
    }).catch(() => {});

    closeShareSheet();
  }, [activeShareReelId, closeShareSheet, selectedShareUserIds]);

  const renderItem = useCallback(
    ({ item, index }: { item: Reel; index: number }) => {
      const isVisible = isFocused && index === viewableIndex;
      const shouldPreload = isFocused && Math.abs(index - viewableIndex) <= 4;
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
            onShare={() => openShareSheet(item.id)}
            onFollow={() => void handleFollow(item.author?.id, item.id)}
            onAuthorPress={() => openAuthorProfile(item)}
            onCaptionPress={() => openRelatedDetails(item.id)}
          />
        </View>
      );
    },
    [commentsByReel, currentFirebaseUid, handleDoubleTapLike, handleFollow, handleLike, handleSave, isFocused, openAuthorProfile, openComments, openRelatedDetails, openShareSheet, sharedReelPreview, viewableIndex]
  );

  const getItemLayout = useCallback(
    (_: any, index: number) => ({
      length: REEL_HEIGHT,
      offset: REEL_HEIGHT * index,
      index,
    }),
    [],
  );

  const selectedShareCount = Object.values(selectedShareUserIds).filter(Boolean).length;
  const activeCommentReel = activeCommentReelId
    ? reels.find((reel) => reel.id === activeCommentReelId)
    : null;
  const activeCommentPost = activeCommentReel ? reelToPost(activeCommentReel) : null;
  const activeDetailsReel = activeDetailsReelId
    ? reels.find((reel) => reel.id === activeDetailsReelId)
    : null;
  const activeDetailsComments = activeDetailsReelId ? commentsByReel[activeDetailsReelId] || [] : [];
  const activeDetailsFlatComments = flattenComments(activeDetailsComments);
  const openRelatedDetails = useCallback((reelId: string) => {
    setActiveDetailsReelId(reelId);
    if (!commentsByReel[reelId]) {
      fetchComments(reelId);
    }
  }, [commentsByReel, fetchComments]);
  const handleCommentPostUpdate = useCallback(
    (postId: string, updater: (post: Post) => Post) => {
      const sourceReel = reels.find((reel) => reel.id === postId);

      if (!sourceReel) {
        return;
      }

      updateReel(postId, getReelUpdatesFromPost(updater(reelToPost(sourceReel))));
    },
    [reels, updateReel],
  );

  const renderShareUser = useCallback(({ item }: { item: ShareUser }) => {
    const isSent = !!sentUserIds[item.id];
    const isSelected = !!selectedShareUserIds[item.id];
    return (
      <TouchableOpacity
        style={[styles.userRow, isSelected && styles.selectedUserRow]}
        activeOpacity={0.85}
        onPress={() => toggleShareUser(item.id)}
      >
        <Image
          source={{ uri: item.photoURL || `https://i.pravatar.cc/100?u=${item.id}` }}
          style={styles.userAvatar}
        />
        <View style={styles.userMeta}>
          <Text style={styles.userName} numberOfLines={1}>
            {item.displayName || item.email || 'User'}
          </Text>
          {item.email ? (
            <Text style={styles.userEmail} numberOfLines={1}>{item.email}</Text>
          ) : null}
        </View>
        <View style={[styles.selectionCircle, isSelected && styles.selectionCircleActive]}>
          <Text style={styles.selectionCheck}>{isSent ? 'Sent' : isSelected ? 'OK' : ''}</Text>
        </View>
      </TouchableOpacity>
    );
  }, [selectedShareUserIds, sentUserIds, toggleShareUser]);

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
        ref={listRef}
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
      <Modal
        visible={!!activeShareReelId}
        transparent
        animationType="slide"
        onRequestClose={closeShareSheet}
      >
        <View style={styles.modalBackdrop}>
          <TouchableOpacity
            style={styles.backdropPressArea}
            activeOpacity={1}
            onPress={closeShareSheet}
          />
          <Animated.View
            style={[styles.sheet, { transform: [{ translateY: shareSheetY }] }]}
            {...shareSheetPanResponder.panHandlers}
          >
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>Share</Text>
            {shareLoading ? (
              <View style={styles.sheetCentered}>
                <ActivityIndicator color="#ffffff" />
              </View>
            ) : (
              <>
                <FlatList
                  data={shareUsers}
                  keyExtractor={(item) => item.id}
                  renderItem={renderShareUser}
                  ListEmptyComponent={
                    <Text style={styles.sheetEmptyText}>No users found.</Text>
                  }
                />
                <TouchableOpacity
                  style={[styles.shareSendButton, selectedShareCount === 0 && styles.shareSendButtonDisabled]}
                  disabled={selectedShareCount === 0}
                  onPress={handleSendShare}
                >
                  <Text style={styles.shareSendButtonText}>
                    {selectedShareCount > 0 ? `Send to ${selectedShareCount}` : 'Select users'}
                  </Text>
                </TouchableOpacity>
              </>
            )}
          </Animated.View>
        </View>
      </Modal>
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

