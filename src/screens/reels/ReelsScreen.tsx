import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import {
  StyleSheet,
  View,
  FlatList,
  Dimensions,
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
import { useIsFocused } from '@react-navigation/native';
import { useReelsStore, Reel } from '../../store/reelsStore';
import { reelsApi } from '../../api/reelsApi';
import { ReelPlayer } from '../../components/reels/ReelPlayer';
import { ReelActions } from '../../components/reels/ReelActions';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const SHEET_HEIGHT = SCREEN_HEIGHT * 0.52;
const SHEET_DISMISS_DISTANCE = 90;

interface ShareUser {
  id: string;
  displayName?: string;
  email?: string;
  photoURL?: string;
}

export const ReelsScreen = () => {
  const isFocused = useIsFocused();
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
  const [localComments, setLocalComments] = useState<Record<string, string[]>>({});
  const [activeShareReelId, setActiveShareReelId] = useState<string | null>(null);
  const [shareUsers, setShareUsers] = useState<ShareUser[]>([]);
  const [shareLoading, setShareLoading] = useState(false);
  const [sentUserIds, setSentUserIds] = useState<Record<string, boolean>>({});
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
        const response = await reelsApi.getFeed(targetPage, 10);

        if (response && Array.isArray(response.data)) {
          if (isInitial) {
            setReels(response.data);
          } else {
            appendReels(response.data);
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

  // ─── Interaction Handlers ───────────────────────────────────────────────
  const handleLike = useCallback(async (reelId: string, isLiked: boolean, currentLikes: number) => {
    updateReel(reelId, {
      isLiked: !isLiked,
      likesCount: isLiked ? Math.max(0, currentLikes - 1) : currentLikes + 1,
    });
    try {
      await reelsApi.likeReel(reelId);
    } catch {
      updateReel(reelId, { isLiked, likesCount: currentLikes });
    }
  }, [updateReel]);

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

  const openComments = useCallback((reelId: string) => {
    isClosingCommentsRef.current = false;
    commentSheetY.setValue(0);
    setActiveCommentReelId(reelId);
    setCommentDraft('');
  }, [commentSheetY]);

  const submitLocalComment = useCallback(() => {
    const text = commentDraft.trim();
    if (!activeCommentReelId || !text) return;

    setLocalComments((prev) => ({
      ...prev,
      [activeCommentReelId]: [...(prev[activeCommentReelId] || []), text],
    }));
    setCommentDraft('');
  }, [activeCommentReelId, commentDraft]);

  const openShareSheet = useCallback(async (reelId: string) => {
    isClosingShareRef.current = false;
    shareSheetY.setValue(0);
    setActiveShareReelId(reelId);
    setShareLoading(true);
    setSentUserIds({});

    try {
      const users = await reelsApi.getShareUsers();
      setShareUsers(users);
    } catch {
      setShareUsers([]);
    } finally {
      setShareLoading(false);
    }
  }, [shareSheetY]);

  const handleSendShare = useCallback(async (userId: string) => {
    if (!activeShareReelId) return;

    setSentUserIds((prev) => ({ ...prev, [userId]: true }));
    await reelsApi.shareReel(activeShareReelId).catch(() => {});
  }, [activeShareReelId]);

  const renderItem = useCallback(
    ({ item, index }: { item: Reel; index: number }) => {
      const isVisible = isFocused && index === viewableIndex;
      const shouldPreload = isFocused && Math.abs(index - viewableIndex) <= 2;
      return (
        <View style={styles.reelContainer}>
          <ReelPlayer
            url={item.mediaUrl}
            thumbnailUrl={item.thumbnailUrl}
            isVisible={isVisible}
            shouldPreload={shouldPreload}
          />
          <ReelActions
            likes={item.likesCount ?? 0}
            comments={(item.commentsCount ?? 0) + (localComments[item.id]?.length || 0)}
            isLiked={item.isLiked}
            isFollowing={item.isFollowing}
            authorName={item.author?.displayName || 'User'}
            authorAvatar={item.author?.photoURL || ''}
            caption={item.caption || ''}
            onLike={() => handleLike(item.id, item.isLiked, item.likesCount)}
            onComment={() => openComments(item.id)}
            onShare={() => openShareSheet(item.id)}
            onFollow={() => handleFollow(item.author?.id, item.id, item.isFollowing)}
          />
        </View>
      );
    },
    [handleFollow, handleLike, isFocused, localComments, openComments, openShareSheet, viewableIndex]
  );

  const getItemLayout = useCallback(
    (_: any, index: number) => ({
      length: SCREEN_HEIGHT,
      offset: SCREEN_HEIGHT * index,
      index,
    }),
    [],
  );

  const activeComments = activeCommentReelId ? localComments[activeCommentReelId] || [] : [];

  const renderShareUser = useCallback(({ item }: { item: ShareUser }) => {
    const isSent = !!sentUserIds[item.id];
    return (
      <View style={styles.userRow}>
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
        <TouchableOpacity
          style={[styles.sendButton, isSent && styles.sentButton]}
          onPress={() => handleSendShare(item.id)}
          disabled={isSent}
        >
          <Text style={[styles.sendButtonText, isSent && styles.sentButtonText]}>
            {isSent ? 'Sent' : 'Send'}
          </Text>
        </TouchableOpacity>
      </View>
    );
  }, [handleSendShare, sentUserIds]);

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
        removeClippedSubviews={false}
        maxToRenderPerBatch={5}
        windowSize={7}
        initialNumToRender={4}
        decelerationRate="fast"
        ListEmptyComponent={
          <View style={[styles.container, styles.centered]}>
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
              keyExtractor={(item, index) => `${item}-${index}`}
              style={styles.commentsList}
              renderItem={({ item }) => (
                <View style={styles.commentBubble}>
                  <Text style={styles.commentAuthor}>You</Text>
                  <Text style={styles.commentText}>{item}</Text>
                </View>
              )}
              ListEmptyComponent={
                <Text style={styles.sheetEmptyText}>No comments yet.</Text>
              }
            />
            <View style={styles.commentInputRow}>
              <TextInput
                value={commentDraft}
                onChangeText={setCommentDraft}
                placeholder="Add a comment"
                placeholderTextColor="rgba(255,255,255,0.45)"
                style={styles.commentInput}
              />
              <TouchableOpacity style={styles.postButton} onPress={submitLocalComment}>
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
              <FlatList
                data={shareUsers}
                keyExtractor={(item) => item.id}
                renderItem={renderShareUser}
                ListEmptyComponent={
                  <Text style={styles.sheetEmptyText}>No users found.</Text>
                }
              />
            )}
          </Animated.View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  reelContainer: {
    height: SCREEN_HEIGHT,
    width: '100%',
    backgroundColor: '#000',
  },
  statusText: {
    color: '#fff',
    marginTop: 16,
    fontSize: 14,
    opacity: 0.7,
  },
  errorText: {
    color: '#ff4444',
    fontSize: 15,
    textAlign: 'center',
    paddingHorizontal: 40,
    marginBottom: 20,
  },
  retryButton: {
    paddingHorizontal: 30,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderRadius: 25,
  },
  retryText: {
    color: '#000',
    fontWeight: 'bold',
  },
  emptyText: {
    color: '#fff',
    fontSize: 16,
    opacity: 0.5,
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  backdropPressArea: {
    flex: 1,
  },
  sheet: {
    height: SHEET_HEIGHT,
    backgroundColor: '#111116',
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 20,
  },
  sheetDragArea: {
    paddingBottom: 2,
  },
  sheetHandle: {
    width: 42,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.28)',
    alignSelf: 'center',
    marginBottom: 14,
  },
  sheetTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 12,
  },
  commentsList: {
    flex: 1,
  },
  commentBubble: {
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255,255,255,0.10)',
  },
  commentAuthor: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 3,
  },
  commentText: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: 14,
  },
  commentInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingTop: 10,
  },
  commentInput: {
    flex: 1,
    minHeight: 44,
    borderRadius: 22,
    paddingHorizontal: 16,
    color: '#fff',
    backgroundColor: 'rgba(255,255,255,0.10)',
  },
  postButton: {
    height: 44,
    paddingHorizontal: 18,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
  },
  postButtonText: {
    color: '#000',
    fontWeight: '700',
  },
  sheetCentered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetEmptyText: {
    color: 'rgba(255,255,255,0.55)',
    textAlign: 'center',
    marginTop: 28,
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
  },
  userAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.10)',
    marginRight: 12,
  },
  userMeta: {
    flex: 1,
    minWidth: 0,
  },
  userName: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
  },
  userEmail: {
    color: 'rgba(255,255,255,0.48)',
    fontSize: 12,
    marginTop: 2,
  },
  sendButton: {
    minWidth: 68,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
  },
  sentButton: {
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  sendButtonText: {
    color: '#000',
    fontSize: 13,
    fontWeight: '700',
  },
  sentButtonText: {
    color: 'rgba(255,255,255,0.70)',
  },
});
