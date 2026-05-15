import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import auth from '@react-native-firebase/auth';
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
  useWindowDimensions,
} from 'react-native';
import { useIsFocused, useRoute, useNavigation, type RouteProp, StackActions } from '@react-navigation/native';
import { type NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path, Circle, Rect } from 'react-native-svg';
import LinearGradient from 'react-native-linear-gradient';
import { RootStackParamList } from '../../navigation/RootNavigator';
import { ShareContentModal } from '../../components/common/ShareContentModal';
import { REELS_PAGE_SIZE, isPlayableReel, useReelsStore, Reel } from '../../store/reelsStore';
import { useFeedStore } from '../../store/feedStore';
import { reelsApi } from '../../api/reelsApi';
import { PostCommentsModal } from '../../components/feed/PostCommentsModal';
import { ReelPlayer } from '../../components/reels/ReelPlayer';
import { ReelActions } from '../../components/reels/ReelActions';
import { BOTTOM_NAV_HEIGHT, SHEET_DISMISS_DISTANCE, styles } from './ReelsScreen.styles';
import { Post } from '../../types';
import { resolveFriendshipState } from '../../services/friends';

interface ShareUser { id: string; displayName?: string; email?: string; photoURL?: string; }
interface ReelComment {
  id: string; text: string; parentId?: string | null; repliesCount?: number; replies?: ReelComment[];
  author?: { id?: string; displayName?: string; email?: string; photoURL?: string; } | null;
}

const getResponseData = (response: any) => response?.data ?? response;
const getLikeSummary = (response: any) => getResponseData(response)?.likeSummary;
const getTotalLikes = (summary: any, fallback: number) => typeof summary?.total === 'number' ? summary.total : fallback;
const getLikedByCurrentUser = (summary: any, fallback: boolean) => typeof summary?.likedByCurrentUser === 'boolean' ? summary.likedByCurrentUser : fallback;
const getCommentsPayload = (response: any) => {
  const data = getResponseData(response);
  return { items: Array.isArray(data?.items) ? data.items : [], total: typeof data?.total === 'number' ? data.total : Array.isArray(data?.items) ? data.items.length : 0 };
};
const getAuthorName = (comment: ReelComment) => comment.author?.displayName || comment.author?.email || 'User';
const extractHashtags = (...values: Array<string | undefined>) => Array.from(new Set(values.join(' ').match(/#[\p{L}\p{N}_]+/gu) || []));
const flattenComments = (comments: ReelComment[]) => comments.flatMap((c) => [c, ...(c.replies || [])]);

const getLikedByText = (reel: Reel) => {
  const total = reel.likeSummary?.total ?? reel.likesCount ?? 0;
  const names = reel.likeSummary?.likedUserNames?.filter(Boolean) || [];
  if (total <= 0) return 'No likes yet';
  if (names.length > 0) {
    const firstNames = names.slice(0, 2).join(', ');
    const otherCount = Math.max(0, total - names.length);
    return otherCount > 0 ? `Liked by ${firstNames} and ${otherCount} others` : `Liked by ${firstNames}`;
  }
  return `${total} ${total === 1 ? 'like' : 'likes'}`;
};

const reelToPost = (reel: Reel): Post => ({
  id: reel.id, user: { id: reel.author?.id || '', firebaseUid: reel.author?.firebaseUid, username: reel.author?.displayName || 'User', displayName: reel.author?.displayName || 'User', avatarUrl: reel.author?.photoURL || '' },
  postType: 'video', mediaUrl: reel.mediaUrl, mediaType: 'video', thumbnailUrl: reel.thumbnailUrl, imageUrl: reel.thumbnailUrl, caption: reel.caption || '',
  likesCount: reel.likesCount ?? 0, commentsCount: reel.commentsCount ?? 0, savesCount: 0, sharesCount: reel.sharesCount ?? 0, isLiked: reel.isLiked ?? false, isBookmarked: false, createdAt: '', privacy: 'public',
});

const getReelUpdatesFromPost = (post: Post): Partial<Reel> => ({
  caption: post.caption, likesCount: post.likesCount, commentsCount: post.commentsCount, sharesCount: post.sharesCount, isLiked: post.isLiked, mediaUrl: post.mediaUrl || post.imageUrl || '', thumbnailUrl: post.thumbnailUrl,
});

export const ReelsScreen = () => {
  const isFocused = useIsFocused();
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { reels, setReels, appendReels, isLoading, setLoading, error, setError, hasMore, page, updateReel } = useReelsStore();
  const syncedPostsById = useFeedStore(state => state.syncedPostsById);
  const syncPostState = useFeedStore(state => state.syncPostState);

  // Dynamic item height = full window height for proper snapping
  const itemHeight = windowHeight;
  const currentUserId = auth().currentUser?.uid;

  const resolvedReels = useMemo(() =>
    reels.map(reel => {
      const synced = syncedPostsById[reel.id];
      if (!synced) return reel;
      return { ...reel, ...(synced.isLiked !== undefined && { isLiked: synced.isLiked }), ...(synced.likesCount !== undefined && { likesCount: synced.likesCount }) };
    }), [reels, syncedPostsById]);

  const [viewableIndex, setViewableIndex] = useState(0);
  const [activeCommentReelId, setActiveCommentReelId] = useState<string | null>(null);
  const [commentsByReel, setCommentsByReel] = useState<Record<string, ReelComment[]>>({});
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [activeShareReelId, setActiveShareReelId] = useState<string | null>(null);
  const [activeDetailsReelId, setActiveDetailsReelId] = useState<string | null>(null);
  const shareSheetY = useRef(new Animated.Value(0)).current;
  const isClosingShareRef = useRef(false);
  const isFetchingRef = useRef(false);
  const flatListRef = useRef<FlatList>(null);
  const route = useRoute<RouteProp<RootStackParamList, 'MainTabs'>>();
  const focusReelId = (route.params as any)?.params?.focusReelId || (route.params as any)?.focusReelId;

  useEffect(() => {
    if (!focusReelId || reels.length === 0) return;
    const reelIndex = reels.findIndex(r => r.id === focusReelId);
    if (reelIndex >= 0) {
      flatListRef.current?.scrollToIndex({ index: reelIndex, animated: true });
      setViewableIndex(reelIndex);
    }
  }, [focusReelId, reels]);

  const fetchReels = useCallback(async (isInitial = false) => {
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
        if (isInitial) { setReels(playableReels); } else { appendReels(playableReels); }
      } else if (isInitial && reels.length === 0) { setError('No reels available at the moment.'); }
    } catch (err: any) {
      if (isInitial || reels.length === 0) { setError(err.message || 'Unable to connect to server'); }
    } finally { setLoading(false); isFetchingRef.current = false; }
  }, [hasMore, page, setReels, appendReels, setLoading, setError, reels.length]);

  useEffect(() => { if (reels.length === 0) { fetchReels(true); } }, [reels.length]);

  const onViewableItemsChanged = useRef(({ viewableItems }: any) => {
    if (viewableItems.length > 0) { setViewableIndex(viewableItems[0].index ?? 0); }
  }).current;
  const viewabilityConfig = useMemo(() => ({ itemVisiblePercentThreshold: 50 }), []);
  const activeVisibleReel = resolvedReels[viewableIndex];
  const activeVisibleReelId = activeVisibleReel?.id;
  const activeVisibleReelIsLiked = activeVisibleReel?.isLiked ?? false;
  const activeVisibleReelLikes = activeVisibleReel?.likesCount ?? 0;

  // Real-time friendship status sync
  useEffect(() => {
    if (!activeVisibleReel || !isFocused) return;
    const authorId = activeVisibleReel.author?.id;
    if (!authorId || authorId === currentUserId) return;

    const syncStatus = async () => {
      try {
        const friendship = await resolveFriendshipState(authorId);
        const isFriend = friendship.state === 'friends';
        const isFollowing = friendship.state === 'outgoing_pending';
        
        // Only update if something changed
        if (activeVisibleReel.isFriend !== isFriend || activeVisibleReel.isFollowing !== isFollowing) {
          setReels(reels.map(r => r.author?.id === authorId ? { ...r, isFriend, isFollowing } : r));
        }
      } catch (err) {
        console.warn('[Reels] Failed to sync friendship status:', err);
      }
    };

    // Initial check on visibility change
    syncStatus();

    // Poll every 10 seconds for live updates while viewing
    const interval = setInterval(syncStatus, 10000);
    return () => clearInterval(interval);
  }, [activeVisibleReelId, isFocused, currentUserId]);

  const applyLikeResult = useCallback((reelId: string, response: any, fallbackLiked: boolean, fallbackLikes: number) => {
    const summary = getLikeSummary(response);
    const nextLiked = getLikedByCurrentUser(summary, fallbackLiked);
    const nextLikes = getTotalLikes(summary, fallbackLikes);
    updateReel(reelId, { isLiked: nextLiked, likesCount: nextLikes, likeSummary: summary });
    syncPostState(reelId, { isLiked: nextLiked, likesCount: nextLikes });
  }, [updateReel, syncPostState]);

  const refreshReelLikes = useCallback(async (reelId: string, fallbackLiked: boolean, fallbackLikes: number) => {
    try { const response = await reelsApi.getReelLikes(reelId); applyLikeResult(reelId, response, fallbackLiked, fallbackLikes); } catch {}
  }, [applyLikeResult]);

  useEffect(() => {
    if (activeVisibleReelId) { refreshReelLikes(activeVisibleReelId, activeVisibleReelIsLiked, activeVisibleReelLikes); }
  }, [activeVisibleReelId, refreshReelLikes]);

  const handleLike = useCallback(async (reelId: string, isLiked: boolean, currentLikes: number) => {
    const nextLiked = !isLiked;
    const nextLikes = nextLiked ? currentLikes + 1 : Math.max(0, currentLikes - 1);
    updateReel(reelId, { isLiked: nextLiked, likesCount: nextLikes });
    syncPostState(reelId, { isLiked: nextLiked, likesCount: nextLikes });
    try {
      const response = nextLiked ? await reelsApi.likeReel(reelId) : await reelsApi.unlikeReel(reelId);
      applyLikeResult(reelId, response, nextLiked, nextLikes);
    } catch { updateReel(reelId, { isLiked, likesCount: currentLikes }); syncPostState(reelId, { isLiked, likesCount: currentLikes }); }
  }, [applyLikeResult, updateReel, syncPostState]);

  const handleDoubleTapLike = useCallback(async (reel: Reel) => {
    if (reel.isLiked) return;
    const currentLikes = reel.likesCount ?? 0;
    const nextLikes = currentLikes + 1;
    updateReel(reel.id, { isLiked: true, likesCount: nextLikes });
    syncPostState(reel.id, { isLiked: true, likesCount: nextLikes });
    try { const response = await reelsApi.likeReel(reel.id); applyLikeResult(reel.id, response, true, nextLikes); }
    catch { updateReel(reel.id, { isLiked: false, likesCount: currentLikes }); syncPostState(reel.id, { isLiked: false, likesCount: currentLikes }); }
  }, [applyLikeResult, updateReel, syncPostState]);

  const handleFollow = useCallback(async (userId: string | undefined, reelId: string, isFollowing: boolean) => {
    if (!userId || isFollowing) return;
    
    // Update all reels by this author to 'isFollowing: true' immediately
    setReels(reels.map(r => r.author?.id === userId ? { ...r, isFollowing: true } : r));
    
    try { 
      await reelsApi.followUser(userId); 
    } catch { 
      // Rollback on error
      setReels(reels.map(r => r.author?.id === userId ? { ...r, isFollowing: false } : r));
    }
  }, [reels, setReels]);

  // ─── Bookmark handler ──────────────────────────────────────────────────
  const handleBookmark = useCallback(async (reelId: string, isBookmarked: boolean) => {
    const next = !isBookmarked;
    updateReel(reelId, { isBookmarked: next });
    try {
      if (next) { await reelsApi.bookmarkReel(reelId); } else { await reelsApi.unbookmarkReel(reelId); }
    } catch { updateReel(reelId, { isBookmarked }); }
  }, [updateReel]);

  // ─── Author press → navigate to UserProfile ───────────────────────────
  const handleAuthorPress = useCallback((reel: Reel) => {
    if (!reel.author) return;
    
    // 1. Close all active modals/overlays immediately
    setActiveCommentReelId(null);
    setActiveShareReelId(null);
    setActiveDetailsReelId(null);

    // 2. Add a tiny delay (100ms) to allow Modal unmounting/closing animations 
    // to complete before pushing the new screen. This prevents "blank screen" 
    // overlays from sticking on top of the new profile screen.
    setTimeout(() => {
      navigation.dispatch(
        StackActions.push('UserProfile', {
          firebaseUid: reel.author.firebaseUid,
          displayName: reel.author.displayName,
          userId: reel.author.id,
        })
      );
    }, 100);
  }, [navigation]);

  const closeComments = useCallback(() => { setActiveCommentReelId(null); }, []);

  const fetchComments = useCallback(async (reelId: string) => {
    setCommentsLoading(true);
    try {
      const response = await reelsApi.getReelComments(reelId);
      const payload = getCommentsPayload(response);
      const commentsWithReplies = await Promise.all(
        payload.items.map(async (comment: ReelComment) => {
          if (!comment.id || !comment.repliesCount) return { ...comment, replies: comment.replies || [] };
          try { const rr = await reelsApi.getCommentReplies(comment.id); return { ...comment, replies: getCommentsPayload(rr).items }; }
          catch { return { ...comment, replies: comment.replies || [] }; }
        })
      );
      setCommentsByReel((prev) => ({ ...prev, [reelId]: commentsWithReplies }));
      updateReel(reelId, { commentsCount: payload.total });
    } catch { setCommentsByReel((prev) => ({ ...prev, [reelId]: prev[reelId] || [] })); }
    finally { setCommentsLoading(false); }
  }, [updateReel]);

  const openComments = useCallback((reelId: string) => { setActiveCommentReelId(reelId); }, []);

  const openRelatedDetails = useCallback((reelId: string) => {
    setActiveDetailsReelId(reelId);
    if (!commentsByReel[reelId]) { fetchComments(reelId); }
  }, [commentsByReel, fetchComments]);

  const activeShareReel = useMemo(() => resolvedReels.find(r => r.id === activeShareReelId) || null, [resolvedReels, activeShareReelId]);

  // ─── Bottom Nav handlers ──────────────────────────────────────────────
  const handleNavHome = useCallback(() => { (navigation as any).navigate('Home'); }, [navigation]);
  const handleNavSearch = useCallback(() => { (navigation as any).navigate('Search'); }, [navigation]);
  const handleNavReels = useCallback(() => {
    flatListRef.current?.scrollToOffset({ offset: 0, animated: true });
  }, []);
  const handleNavPost = useCallback(() => {
    navigation.getParent()?.navigate('CreatePost' as never);
  }, [navigation]);
  const handleNavProfile = useCallback(() => { (navigation as any).navigate('Profile'); }, [navigation]);

  const renderItem = useCallback(
    ({ item, index }: { item: Reel; index: number }) => {
      const isVisible = isFocused && index === viewableIndex;
      const shouldPreload = isFocused && Math.abs(index - viewableIndex) <= 4;
      return (
        <View style={[styles.reelContainer, { height: itemHeight }]}>
          <ReelPlayer
            url={item.mediaUrl}
            thumbnailUrl={item.thumbnailUrl}
            isVisible={isVisible}
            shouldPreload={shouldPreload}
            onDoubleTap={() => handleDoubleTapLike(item)}
            containerHeight={itemHeight}
          />
          <ReelActions
            likes={item.likesCount ?? 0}
            comments={item.commentsCount ?? commentsByReel[item.id]?.length ?? 0}
            isLiked={item.isLiked}
            isBookmarked={item.isBookmarked}
            isFollowing={item.isFollowing}
            isFriend={item.isFriend ?? false}
            authorName={item.author?.displayName || 'User'}
            authorAvatar={item.author?.photoURL || ''}
            caption={item.caption || ''}
            likedByText={getLikedByText(item)}
            onLike={() => handleLike(item.id, item.isLiked, item.likesCount)}
            onComment={() => openComments(item.id)}
            onShare={() => setActiveShareReelId(item.id)}
            onBookmark={() => handleBookmark(item.id, item.isBookmarked ?? false)}
            onAddFriend={() => handleFollow(item.author?.id, item.id, item.isFollowing)}
            onAuthorPress={() => handleAuthorPress(item)}
            onCaptionPress={() => openComments(item.id)}
            isOwnPost={item.author?.firebaseUid === currentUserId}
            bottomInset={insets.bottom + BOTTOM_NAV_HEIGHT}
          />
        </View>
      );
    },
    [commentsByReel, handleDoubleTapLike, handleFollow, handleLike, handleBookmark, handleAuthorPress, isFocused, openComments, viewableIndex, itemHeight]
  );

  const getItemLayout = useCallback((_: any, index: number) => ({ length: itemHeight, offset: itemHeight * index, index }), [itemHeight]);

  const activeCommentReel = activeCommentReelId ? resolvedReels.find((r) => r.id === activeCommentReelId) : null;
  const activeCommentPost = activeCommentReel ? reelToPost(activeCommentReel) : null;
  const activeDetailsReel = activeDetailsReelId ? resolvedReels.find((r) => r.id === activeDetailsReelId) : null;
  const activeDetailsComments = activeDetailsReelId ? commentsByReel[activeDetailsReelId] || [] : [];
  const activeDetailsFlatComments = flattenComments(activeDetailsComments);
  const activeDetailsHashtags = extractHashtags(activeDetailsReel?.caption, ...activeDetailsFlatComments.map((c) => c.text));

  const handleCommentPostUpdate = useCallback((postId: string, updater: (post: Post) => Post) => {
    const sourceReel = resolvedReels.find((r) => r.id === postId);
    if (!sourceReel) return;
    const updatedPost = updater(reelToPost(sourceReel));
    updateReel(postId, getReelUpdatesFromPost(updatedPost));
    syncPostState(postId, { isLiked: updatedPost.isLiked, likesCount: updatedPost.likesCount, commentsCount: updatedPost.commentsCount });
  }, [resolvedReels, updateReel, syncPostState]);

  if (isLoading && reels.length === 0) {
    return (
      <View style={[styles.container, styles.centered]}>
        <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
        <ActivityIndicator size="large" color="#ffffff" />
        <Text style={styles.statusText}>Fetching Reels...</Text>
      </View>
    );
  }

  if (error && reels.length === 0) {
    return (
      <View style={[styles.container, styles.centered]}>
        <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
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
        ref={flatListRef}
        data={resolvedReels}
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
        maxToRenderPerBatch={8}
        windowSize={11}
        initialNumToRender={7}
        decelerationRate="fast"
        snapToInterval={itemHeight}
        snapToAlignment="start"
        ListEmptyComponent={
          <View style={[styles.container, styles.centered]}>
            <Text style={styles.emptyText}>No reels found. Try again later.</Text>
          </View>
        }
      />

      {/* ─── Bottom Navigation ──────────────────────────────────────── */}
      <View style={[styles.bottomNavSafeArea, { paddingBottom: insets.bottom }]}>
        <View style={styles.bottomNavContent}>
          <TouchableOpacity style={styles.navItem} onPress={handleNavHome} activeOpacity={0.7}>
            <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
              <Path d="M3 9.5L12 3l9 6.5V20a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V9.5z" stroke="rgba(255,255,255,0.7)" strokeWidth={1.8} strokeLinejoin="round" />
              <Path d="M9 21V12h6v9" stroke="rgba(255,255,255,0.7)" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
            </Svg>
          </TouchableOpacity>

          <TouchableOpacity style={styles.navItem} onPress={handleNavSearch} activeOpacity={0.7}>
            <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
              <Circle cx="11" cy="11" r="7" stroke="rgba(255,255,255,0.7)" strokeWidth={1.8} />
              <Path d="M16.5 16.5L21 21" stroke="rgba(255,255,255,0.7)" strokeWidth={1.9} strokeLinecap="round" />
            </Svg>
          </TouchableOpacity>

          <TouchableOpacity style={styles.navItem} onPress={handleNavPost} activeOpacity={0.7}>
            <LinearGradient colors={['#7B61FF', '#FF6B9D']} start={{x: 0, y: 0}} end={{x: 1, y: 1}} style={styles.navItemAdd}>
              <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
                <Path d="M12 5v14M5 12h14" stroke="#fff" strokeWidth={2.2} strokeLinecap="round" />
              </Svg>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity style={styles.navItem} onPress={handleNavReels} activeOpacity={0.7}>
            <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
              <Rect x="2" y="2" width="20" height="20" rx="4" stroke="#fff" strokeWidth={1.8} />
              <Path d="M9.5 8.5l7 3.5-7 3.5V8.5z" fill="#fff" />
            </Svg>
          </TouchableOpacity>

          <TouchableOpacity style={styles.navItem} onPress={handleNavProfile} activeOpacity={0.7}>
            <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
              <Circle cx="12" cy="8" r="4" stroke="rgba(255,255,255,0.7)" strokeWidth={1.8} />
              <Path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" stroke="rgba(255,255,255,0.7)" strokeWidth={1.8} strokeLinecap="round" />
            </Svg>
          </TouchableOpacity>
        </View>
      </View>

      <PostCommentsModal
        visible={!!activeCommentReelId}
        post={activeCommentPost}
        onClose={closeComments}
        onPostUpdate={() => {}}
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
        onShareComplete={(newCount) => { if (activeShareReelId) { updateReel(activeShareReelId, { sharesCount: newCount }); } }}
      />

      <Modal visible={!!activeDetailsReelId} transparent animationType="slide" onRequestClose={() => setActiveDetailsReelId(null)}>
        <View style={styles.modalBackdrop}>
          <TouchableOpacity style={styles.backdropPressArea} activeOpacity={1} onPress={() => setActiveDetailsReelId(null)} />
          <View style={styles.sheet}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>{activeDetailsReel?.author?.displayName || 'Reel details'}</Text>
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
                  {activeDetailsHashtags.length > 0 ? (
                    <View style={styles.relatedSection}>
                      <Text style={styles.relatedSectionTitle}>Hashtags</Text>
                      <View style={styles.hashtagWrap}>
                        {activeDetailsHashtags.map((tag) => (
                          <View style={styles.hashtagPill} key={tag}><Text style={styles.hashtagText}>{tag}</Text></View>
                        ))}
                      </View>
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
                <Text style={styles.sheetEmptyText}>{commentsLoading ? 'Loading comments...' : 'No comments available.'}</Text>
              }
            />
          </View>
        </View>
      </Modal>
    </View>
  );
};
