import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import {
  View,
  FlatList,
  StatusBar,
  ActivityIndicator,
  Text,
  TouchableOpacity,
  Modal,
  KeyboardAvoidingView,
  Platform,
  TextInput,
  Image,
  Animated,
  PanResponder,
} from 'react-native';
import auth from '@react-native-firebase/auth';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import Svg, { Path } from 'react-native-svg';
import { REELS_PAGE_SIZE, isPlayableReel, useReelsStore, Reel } from '../../store/reelsStore';
import { reelsApi } from '../../api/reelsApi';
import { ReelPlayer } from '../../components/reels/ReelPlayer';
import { ReelActions } from '../../components/reels/ReelActions';
import { REEL_HEIGHT, SHEET_DISMISS_DISTANCE, styles } from './ReelsScreen.styles';
import { type RootStackParamList } from '../../navigation/RootNavigator';
import { type NativeStackNavigationProp } from '@react-navigation/native-stack';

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

const getCommentPayload = (response: any) => {
  const data = getResponseData(response);
  return data?.comment ?? data;
};

const getAuthorName = (comment: ReelComment) =>
  comment.author?.displayName || comment.author?.email || 'User';

const getAuthorAvatar = (comment: ReelComment) =>
  comment.author?.photoURL || `https://i.pravatar.cc/100?u=${comment.author?.id || comment.id}`;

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

export const ReelsScreen = () => {
  const isFocused = useIsFocused();
  const navigation = useNavigation<NavigationProp>();
  const currentFirebaseUid = auth().currentUser?.uid || '';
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
  const [commentDraft, setCommentDraft] = useState('');
  const [commentsByReel, setCommentsByReel] = useState<Record<string, ReelComment[]>>({});
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [replyingToComment, setReplyingToComment] = useState<ReelComment | null>(null);
  const [activeShareReelId, setActiveShareReelId] = useState<string | null>(null);
  const [shareUsers, setShareUsers] = useState<ShareUser[]>([]);
  const [shareLoading, setShareLoading] = useState(false);
  const [sentUserIds, setSentUserIds] = useState<Record<string, boolean>>({});
  const [selectedShareUserIds, setSelectedShareUserIds] = useState<Record<string, boolean>>({});
  const [activeDetailsReelId, setActiveDetailsReelId] = useState<string | null>(null);
  const commentSheetY = useRef(new Animated.Value(0)).current;
  const shareSheetY = useRef(new Animated.Value(0)).current;
  const isClosingCommentsRef = useRef(false);
  const isClosingShareRef = useRef(false);
  const isFetchingRef = useRef(false);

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

  const onViewableItemsChanged = useRef(({ viewableItems }: any) => {
    if (viewableItems.length > 0) {
      setViewableIndex(viewableItems[0].index ?? 0);
    }
  }).current;

  const viewabilityConfig = useMemo(() => ({
    itemVisiblePercentThreshold: 50,
  }), []);
  const activeVisibleReel = reels[viewableIndex];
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

  useEffect(() => {
    if (activeVisibleReelId) {
      refreshReelLikes(
        activeVisibleReelId,
        activeVisibleReelFallbackRef.current.isLiked,
        activeVisibleReelFallbackRef.current.likesCount,
      );
    }
  }, [activeVisibleReelId, refreshReelLikes]);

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

  const handleFollow = useCallback(async (userId: string | undefined, reelId: string, isFollowing: boolean) => {
    if (!userId || isFollowing) return;

    updateReel(reelId, { isFollowing: true });
    try {
      await reelsApi.followUser(userId);
    } catch {
      updateReel(reelId, { isFollowing: false });
    }
  }, [updateReel]);

  const closeComments = useCallback(() => {
    if (isClosingCommentsRef.current || !activeCommentReelId) return;

    isClosingCommentsRef.current = true;
    commentSheetY.stopAnimation();
    setActiveCommentReelId(null);
    commentSheetY.setValue(0);
  }, [activeCommentReelId, commentSheetY]);

  const closeShareSheet = useCallback(() => {
    if (isClosingShareRef.current || !activeShareReelId) return;

    isClosingShareRef.current = true;
    shareSheetY.stopAnimation();
    setActiveShareReelId(null);
    shareSheetY.setValue(0);
  }, [activeShareReelId, shareSheetY]);

  const commentSheetPanResponder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: (_, gestureState) =>
      gestureState.dy > 8 && Math.abs(gestureState.dy) > Math.abs(gestureState.dx),
    onPanResponderMove: (_, gestureState) => {
      if (gestureState.dy > 0) {
        commentSheetY.setValue(gestureState.dy);
      }
    },
    onPanResponderRelease: (_, gestureState) => {
      if (gestureState.dy > SHEET_DISMISS_DISTANCE || gestureState.vy > 0.8) {
        closeComments();
        return;
      }

      Animated.spring(commentSheetY, {
        toValue: 0,
        useNativeDriver: true,
      }).start();
    },
  }), [closeComments, commentSheetY]);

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
    isClosingCommentsRef.current = false;
    commentSheetY.setValue(0);
    setActiveCommentReelId(reelId);
    setCommentDraft('');
    setReplyingToComment(null);
    fetchComments(reelId);
  }, [commentSheetY, fetchComments]);

  const submitComment = useCallback(async () => {
    const text = commentDraft.trim();
    if (!activeCommentReelId || !text) return;

    const previousComments = commentsByReel[activeCommentReelId] || [];
    const previousCount = reels.find((reel) => reel.id === activeCommentReelId)?.commentsCount ?? 0;
    const activeReplyTarget = replyingToComment;

    if (activeReplyTarget?.id) {
      const optimisticReply: ReelComment = {
        id: `local-reply-${Date.now()}`,
        text,
        parentId: activeReplyTarget.id,
        author: { displayName: 'You' },
      };

      setCommentsByReel((prev) => ({
        ...prev,
        [activeCommentReelId]: (prev[activeCommentReelId] || []).map((comment) =>
          comment.id === activeReplyTarget.id
            ? {
                ...comment,
                repliesCount: (comment.repliesCount || 0) + 1,
                replies: [...(comment.replies || []), optimisticReply],
              }
            : comment,
        ),
      }));
      setCommentDraft('');
      setReplyingToComment(null);
      updateReel(activeCommentReelId, { commentsCount: previousCount + 1 });

      try {
        const response = await reelsApi.replyToComment(activeReplyTarget.id, text);
        const savedReply = getCommentPayload(response);
        setCommentsByReel((prev) => ({
          ...prev,
          [activeCommentReelId]: (prev[activeCommentReelId] || []).map((comment) =>
            comment.id === activeReplyTarget.id
              ? {
                  ...comment,
                  replies: [
                    ...(comment.replies || []).filter((reply) => reply.id !== optimisticReply.id),
                    savedReply,
                  ],
                }
              : comment,
          ),
        }));
      } catch {
        setCommentsByReel((prev) => ({
          ...prev,
          [activeCommentReelId]: previousComments,
        }));
        updateReel(activeCommentReelId, { commentsCount: previousCount });
        setReplyingToComment(activeReplyTarget);
        setCommentDraft(text);
      }
      return;
    }

    const optimisticComment: ReelComment = {
      id: `local-${Date.now()}`,
      text,
      author: { displayName: 'You' },
      replies: [],
    };

    setCommentsByReel((prev) => ({
      ...prev,
      [activeCommentReelId]: [optimisticComment, ...previousComments],
    }));
    setCommentDraft('');
    updateReel(activeCommentReelId, {
      commentsCount: previousCount + 1,
    });

    try {
      const response = await reelsApi.commentOnReel(activeCommentReelId, text);
      const savedComment = getCommentPayload(response);
      setCommentsByReel((prev) => ({
        ...prev,
        [activeCommentReelId]: [
          savedComment,
          ...(prev[activeCommentReelId] || []).filter((comment) => comment.id !== optimisticComment.id),
        ],
      }));
      updateReel(activeCommentReelId, {
        commentsCount: previousCount + 1,
      });
    } catch {
      setCommentsByReel((prev) => ({
        ...prev,
        [activeCommentReelId]: previousComments,
      }));
      updateReel(activeCommentReelId, {
        commentsCount: previousCount,
      });
      setCommentDraft(text);
    }
  }, [activeCommentReelId, commentDraft, commentsByReel, reels, replyingToComment, updateReel]);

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
    const userIds = Object.entries(selectedShareUserIds)
      .filter(([, selected]) => selected)
      .map(([userId]) => userId);

    if (userIds.length === 0) return;

    setSentUserIds((prev) => {
      const next = { ...prev };
      userIds.forEach((userId) => {
        next[userId] = true;
      });
      return next;
    });

    await reelsApi.shareReel(activeShareReelId, userIds).catch(() => {});
  }, [activeShareReelId, selectedShareUserIds]);

  const renderItem = useCallback(
    ({ item, index }: { item: Reel; index: number }) => {
      const isVisible = isFocused && index === viewableIndex;
      const shouldPreload = isFocused && Math.abs(index - viewableIndex) <= 4;
      const authorFirebaseUid = item.author?.firebaseUid;
      const isOwnReel = Boolean(
        currentFirebaseUid && authorFirebaseUid && currentFirebaseUid === authorFirebaseUid,
      );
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
            isFollowing={item.isFollowing}
            isBookmarked={item.isBookmarked}
            authorName={item.author?.displayName || 'User'}
            authorAvatar={item.author?.photoURL || ''}
            caption={item.caption || ''}
            likedByText={getLikedByText(item)}
            showFollowButton={!isOwnReel}
            onLike={() => handleLike(item.id, item.isLiked, item.likesCount)}
            onComment={() => openComments(item.id)}
            onSave={() => handleSave(item.id, item.isBookmarked, item.savesCount ?? 0)}
            onShare={() => openShareSheet(item.id)}
            onFollow={() => handleFollow(item.author?.id, item.id, item.isFollowing)}
            onAuthorPress={() => openAuthorProfile(item)}
            onCaptionPress={() => openRelatedDetails(item.id)}
          />
        </View>
      );
    },
    [commentsByReel, currentFirebaseUid, handleDoubleTapLike, handleFollow, handleLike, handleSave, isFocused, openAuthorProfile, openComments, openRelatedDetails, openShareSheet, viewableIndex]
  );

  const getItemLayout = useCallback(
    (_: any, index: number) => ({
      length: REEL_HEIGHT,
      offset: REEL_HEIGHT * index,
      index,
    }),
    [],
  );

  const activeComments = activeCommentReelId ? commentsByReel[activeCommentReelId] || [] : [];
  const selectedShareCount = Object.values(selectedShareUserIds).filter(Boolean).length;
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

  const renderCommentThread = useCallback((comment: ReelComment, isReply = false) => (
    <View style={[styles.commentThread, isReply && styles.replyThread]} key={comment.id}>
      <View style={styles.commentRow}>
        <Image
          source={{ uri: getAuthorAvatar(comment) }}
          style={isReply ? styles.replyAvatar : styles.commentAvatar}
        />
        <View style={styles.commentBody}>
          <View style={styles.commentBubble}>
            <Text style={styles.commentAuthor}>
              {getAuthorName(comment)}
            </Text>
            <Text style={styles.commentText}>{comment.text}</Text>
          </View>
          {!isReply ? (
            <TouchableOpacity
              style={styles.replyButton}
              activeOpacity={0.75}
              onPress={() => {
                setReplyingToComment(comment);
                setCommentDraft('');
              }}
            >
              <Text style={styles.replyButtonText}>Reply</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
      {!isReply && comment.replies?.length ? (
        <View style={styles.repliesList}>
          {comment.replies.map((reply) => renderCommentThread(reply, true))}
        </View>
      ) : null}
    </View>
  ), []);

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
  if (isLoading && reels.length === 0) {
    return (
      <View style={[styles.container, styles.centered]}>
        <StatusBar barStyle="light-content" translucent />
        <ActivityIndicator size="large" color="#ffffff" />
        <Text style={styles.statusText}>Fetching Reels...</Text>
      </View>
    );
  }

  if (error && reels.length === 0) {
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
        data={reels}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        pagingEnabled
        showsVerticalScrollIndicator={false}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        onEndReached={() => fetchReels(false)}
        onEndReachedThreshold={0.5}
        getItemLayout={getItemLayout}
        contentContainerStyle={reels.length === 0 ? styles.emptyListContent : undefined}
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
      <Modal
        visible={!!activeCommentReelId}
        transparent
        animationType="slide"
        onRequestClose={closeComments}
      >
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <TouchableOpacity
            style={styles.backdropPressArea}
            activeOpacity={1}
            onPress={closeComments}
          />
          <Animated.View
            style={[styles.sheet, { transform: [{ translateY: commentSheetY }] }]}
          >
            <View style={styles.sheetDragArea} {...commentSheetPanResponder.panHandlers}>
              <View style={styles.sheetHandle} />
              <Text style={styles.sheetTitle}>Comments</Text>
            </View>
            <FlatList
              data={activeComments}
              keyExtractor={(item, index) => item.id || `${item.text}-${index}`}
              style={styles.commentsList}
              renderItem={({ item }) => renderCommentThread(item)}
              ListEmptyComponent={
                <Text style={styles.sheetEmptyText}>
                  {commentsLoading ? 'Loading comments...' : 'No comments yet.'}
                </Text>
              }
            />
            {replyingToComment ? (
              <View style={styles.replyTargetRow}>
                <Text style={styles.replyTargetText} numberOfLines={1}>
                  Replying to {getAuthorName(replyingToComment)}
                </Text>
                <TouchableOpacity onPress={() => setReplyingToComment(null)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <Text style={styles.replyCancelText}>Cancel</Text>
                </TouchableOpacity>
              </View>
            ) : null}
            <View style={styles.commentInputRow}>
              <TextInput
                value={commentDraft}
                onChangeText={setCommentDraft}
                placeholder={replyingToComment ? 'Add a reply' : 'Add a comment'}
                placeholderTextColor="rgba(255,255,255,0.45)"
                style={styles.commentInput}
              />
              <TouchableOpacity style={styles.postButton} onPress={submitComment}>
                <Text style={styles.postButtonText}>Post</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </KeyboardAvoidingView>
      </Modal>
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

