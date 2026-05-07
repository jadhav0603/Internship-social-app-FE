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
  SafeAreaView,
} from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { useReelsStore, Reel } from '../../store/reelsStore';
import { reelsApi } from '../../api/reelsApi';
import { ReelPlayer } from '../../components/reels/ReelPlayer';
import { ReelActions } from '../../components/reels/ReelActions';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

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
        console.error('[ReelsScreen] Fetch Error:', err);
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
    fetchReels(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onViewableItemsChanged = useRef(({ viewableItems }: any) => {
    if (viewableItems.length > 0) {
      setViewableIndex(viewableItems[0].index ?? 0);
    }
  }).current;

  const viewabilityConfig = useMemo(() => ({
    itemVisiblePercentThreshold: 50,
  }), []);

  // ─── Interaction Handlers ───────────────────────────────────────────────
  const handleLike = async (reelId: string, isLiked: boolean, currentLikes: number) => {
    updateReel(reelId, {
      isLiked: !isLiked,
      likesCount: isLiked ? Math.max(0, currentLikes - 1) : currentLikes + 1,
    });
    try {
      await reelsApi.likeReel(reelId);
    } catch {
      updateReel(reelId, { isLiked, likesCount: currentLikes });
    }
  };

  const handleFollow = async (userId: string, reelId: string, isFollowing: boolean) => {
    updateReel(reelId, { isFollowing: !isFollowing });
    try {
      await reelsApi.followUser(userId);
    } catch {
      updateReel(reelId, { isFollowing });
    }
  };

  const renderItem = useCallback(
    ({ item, index }: { item: Reel; index: number }) => {
      const isVisible = isFocused && index === viewableIndex;
      return (
        <View style={styles.reelContainer}>
          <ReelPlayer
            url={item.mediaUrl}
            thumbnailUrl={item.thumbnailUrl}
            isVisible={isVisible}
          />
          <ReelActions
            likes={item.likesCount ?? 0}
            comments={item.commentsCount ?? 0}
            isLiked={item.isLiked}
            isFollowing={item.isFollowing}
            authorName={item.author?.displayName || 'User'}
            authorAvatar={item.author?.photoURL || ''}
            caption={item.caption || ''}
            onLike={() => handleLike(item.id, item.isLiked, item.likesCount)}
            onComment={() => {}}
            onShare={() => reelsApi.shareReel(item.id).catch(() => {})}
            onFollow={() => handleFollow(item.author?.id, item.id, item.isFollowing)}
          />
        </View>
      );
    },
    [isFocused, viewableIndex]
  );

  const getItemLayout = useCallback(
    (_: any, index: number) => ({
      length: SCREEN_HEIGHT,
      offset: SCREEN_HEIGHT * index,
      index,
    }),
    [],
  );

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
        removeClippedSubviews={true}
        maxToRenderPerBatch={2}
        windowSize={3}
        initialNumToRender={1}
        decelerationRate="fast"
        ListEmptyComponent={
          <View style={[styles.container, styles.centered]}>
            <Text style={styles.emptyText}>No reels found. Try again later.</Text>
          </View>
        }
      />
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
});
