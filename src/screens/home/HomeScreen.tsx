import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import auth from '@react-native-firebase/auth';
import { type RouteProp, useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { type NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  ActivityIndicator,
  AppState,
  type AppStateStatus,
  InteractionManager,
  type FlatListProps,
  Platform,
  RefreshControl,
  StatusBar,
  StyleSheet,
  View,
  type ListRenderItem,
  type ViewToken,
} from 'react-native';
import Animated, {
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FeedHeader } from '../../components/feed/FeedHeader';
import { PostCard } from '../../components/feed/PostCard';
import { PostCommentsModal } from '../../components/feed/PostCommentsModal';
import { PostLikesModal } from '../../components/feed/PostLikesModal';
import { UserDiscoverRow } from '../../components/feed/UserDiscoverRow';
import { SuggestedUsersRow } from '../../components/feed/SuggestedUsersRow';
// import {DynamicBackground} from '../../components/feed/DynamicBackground';
import { ShareContentModal } from '../../components/common/ShareContentModal';
import { FeedSkeleton } from '../../components/loaders/SkeletonLoader';
import { NAV } from '../../global/constants';
import { useTheme } from '../../context/ThemeContext';
import { useFeed } from '../../hooks/useFeed';
import { type RootStackParamList } from '../../navigation/RootNavigator';
import {
  ensureChatSocketConnected,
  subscribeToChatSocketEvent,
  subscribeToChatSocketLifecycle,
  syncUnreadConversations,
  type ConversationUpdatePayload,
  type RealtimeMessagePayload,
} from '../../services/chatmessaging/chatSocketManager';
import { CHAT_SOCKET_EVENTS } from '../../services/chatmessaging/socketEvents';
import { fetchIncomingFriendRequestCount } from '../../services/friends';
import { fetchUnreadNotificationCount } from '../../services/notifications';
import { useChatStore } from '../../store/chatStore';
import { useFeedStore } from '../../store/feedStore';
import { useNotificationStore } from '../../store/notificationStore';
import { Colors } from '../../theme/colors';
import { type Post } from '../../types';

const getActiveMediaUrl = (post?: Post) => {
  if (!post) {
    return null;
  }

  if (post.media?.resourceType === 'video') {
    return post.media.secureUrl || post.mediaUrl || post.imageUrl || null;
  }

  return post.imageUrl || post.media?.secureUrl || post.mediaUrl || null;
};

type ListHeaderComponentProps = {
  topInset: number;
  headerHeight: number;
};

const HEADER_HEIGHT = 56;

const ListHeaderComponent = React.memo(
  ({
    topInset,
    headerHeight,
  }: ListHeaderComponentProps) => (
    <View>
      <View style={[styles.listHeaderSpacer, { height: topInset + headerHeight + 10 }]} />
      <UserDiscoverRow />
    </View>
  ),
);

const ListFooterComponent = React.memo(({ loading }: { loading: boolean }) =>
  loading ? (
    <View style={styles.footer}>
      <ActivityIndicator color={Colors.accent.purple} size="small" />
    </View>
  ) : null,
);

type FeedItemProps = {
  item: Post;
  index: number;
  scrollY: SharedValue<number>;
  handleLike: (id: string) => void;
  handleBookmark: (id: string) => void;
  setCommentsPost: (post: Post) => void;
  setLikesPost: (post: Post) => void;
  handleOpenProfileFromPost: (post: Post) => void;
  setSharePost: (post: Post) => void;
  highlightedPostId: string | null;
};

const FeedItem = React.memo(({
  item,
  index,
  scrollY,
  handleLike,
  handleBookmark,
  setCommentsPost,
  setLikesPost,
  handleOpenProfileFromPost,
  setSharePost,
  highlightedPostId,
}: FeedItemProps) => {
  return (
    <View>
      <PostCard
        post={item}
        scrollY={scrollY}
        onLike={handleLike}
        onBookmark={handleBookmark}
        onCommentPress={setCommentsPost}
        onLikesPress={setLikesPost}
        onPressProfile={handleOpenProfileFromPost}
        onShare={setSharePost}
        style={highlightedPostId === item.id ? styles.highlightedCard : undefined}
      />
      {(index + 1) % 10 === 0 && <SuggestedUsersRow />}
    </View>
  );
});

export const HomeScreen: React.FC = () => {
  const { isDarkMode, themeMode } = useTheme();
  const listRef = useRef<Animated.FlatList<Post>>(null);
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const insets = useSafeAreaInsets();
  const scrollY = useSharedValue(0);
  const lastScrollY = useSharedValue(0);
  const isHeaderVisible = useSharedValue(1);
  const setActivePostUrl = useFeedStore(store => store.setActivePostUrl);
  const updatePost = useFeedStore(store => store.updatePost);
  const { hydrateUnread, upsertConversationUnread, resetUnread } = useChatStore();

  // feature/friends-network: unread notification count for heart badge
  const unreadNotificationCount = useNotificationStore(
    state => state.unreadNotificationCount,
  );
  const setUnreadNotificationCount = useNotificationStore(
    state => state.setUnreadNotificationCount,
  );

  // dev: pending friend request count
  const pendingFriendRequestCount = useNotificationStore(
    state => state.pendingFriendRequestCount,
  );
  const setPendingFriendRequestCount = useNotificationStore(
    state => state.setPendingFriendRequestCount,
  );

  const [commentsPost, setCommentsPost] = useState<Post | null>(null);
  const [likesPost, setLikesPost] = useState<Post | null>(null);
  const {
    posts,
    isLoading,
    isRefreshing,
    loadFeed,
    refreshFeed,
    loadMore,
    handleLike,
    handleBookmark,
  } = useFeed();

  const route = useRoute<RouteProp<RootStackParamList, 'MainTabs'>>();
  const sharedPostId = (route.params as any)?.params?.sharedPostId || (route.params as any)?.sharedPostId;
  const [sharePost, setSharePost] = useState<Post | null>(null);
  const [highlightedPostId, setHighlightedPostId] = useState<string | null>(null);
  const pendingScrollIndexRef = useRef<number | null>(null);

  useEffect(() => {
    if (!sharedPostId || posts.length === 0) return;

    const postIndex = posts.findIndex(p => p.id === sharedPostId);
    if (postIndex >= 0) {
      listRef.current?.scrollToIndex({
        index: postIndex,
        animated: true,
        viewPosition: 0.5,
      });

      setHighlightedPostId(sharedPostId);
      setTimeout(() => setHighlightedPostId(null), 3000);

      // Clear navigation params
      navigation.setParams({ params: { sharedPostId: undefined } } as any);
    }
  }, [sharedPostId, posts, navigation]);


  useEffect(() => {
    loadFeed();
  }, [loadFeed]);

  useEffect(() => {
    const unsubscribe = navigation.addListener('tabPress' as never, () => {
      if (!navigation.isFocused()) {
        return;
      }

      listRef.current?.scrollToOffset({ offset: 0, animated: true });
      setTimeout(() => {
        refreshFeed();
      }, 150);
    });

    return unsubscribe;
  }, [navigation, refreshFeed]);

  const lastActiveUrlRef = useRef<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;

      if (lastActiveUrlRef.current) {
        setActivePostUrl(lastActiveUrlRef.current);
      }

      // dev: load incoming friend request count after interactions settle
      const loadFriendRequestCount = async () => {
        if (!auth().currentUser) {
          if (active) {
            setPendingFriendRequestCount(0);
          }
          return;
        }

        try {
          const nextCount = await fetchIncomingFriendRequestCount();
          if (active) {
            setPendingFriendRequestCount(nextCount);
          }
        } catch {
          if (active) {
            setPendingFriendRequestCount(0);
          }
        }
      };

      const interactionTask = InteractionManager.runAfterInteractions(() => {
        loadFriendRequestCount().catch(() => { });
      });

      return () => {
        active = false;
        interactionTask.cancel();
        lastActiveUrlRef.current = useFeedStore.getState().activePostUrl;
        setActivePostUrl(null);
      };
    }, [setActivePostUrl, setPendingFriendRequestCount]),
  );

  // ─── Unread notification count polling (feature/friends-network) ───────────
  // Polls every 30s while the app is foregrounded so the badge on the heart
  // icon reflects new notifications in near real-time.
  useEffect(() => {
    let pollTimer: ReturnType<typeof setInterval> | null = null;
    let currentAppState: AppStateStatus = AppState.currentState;

    const fetchCount = async () => {
      if (!auth().currentUser) {
        return;
      }
      try {
        const count = await fetchUnreadNotificationCount();
        setUnreadNotificationCount(count);
      } catch {
        // non-critical
      }
    };

    const startPolling = () => {
      fetchCount().catch(() => {});
      if (!pollTimer) {
        pollTimer = setInterval(() => {
          fetchCount().catch(() => {});
        }, 30_000);
      }
    };

    const stopPolling = () => {
      if (pollTimer) {
        clearInterval(pollTimer);
        pollTimer = null;
      }
    };

    if (currentAppState === 'active') {
      startPolling();
    }

    const subscription = AppState.addEventListener(
      'change',
      (nextState: AppStateStatus) => {
        const wasBackground =
          currentAppState === 'background' || currentAppState === 'inactive';
        currentAppState = nextState;
        if (nextState === 'active' && wasBackground) {
          startPolling();
        } else if (nextState !== 'active') {
          stopPolling();
        }
      },
    );

    return () => {
      stopPolling();
      subscription.remove();
    };
  }, [setUnreadNotificationCount]);

  useEffect(() => {
    let active = true;

    const hydrateUnreadState = async () => {
      try {
        if (!auth().currentUser) {
          resetUnread();
          return;
        }

        const conversationResponse = await syncUnreadConversations();

        if (!active) {
          return;
        }

        hydrateUnread(conversationResponse.items);
        await ensureChatSocketConnected();
      } catch {
        if (active) {
          resetUnread();
        }
      }
    };

    const unsubscribeMessageNew = subscribeToChatSocketEvent(
      CHAT_SOCKET_EVENTS.messageNew,
      (payload: RealtimeMessagePayload) => {
        upsertConversationUnread(
          payload.conversationId,
          payload.conversation.unreadCount,
        );
      },
    );

    const unsubscribeConversationUpdate = subscribeToChatSocketEvent(
      CHAT_SOCKET_EVENTS.conversationUpdate,
      (payload: ConversationUpdatePayload) => {
        upsertConversationUnread(
          payload.conversationId,
          payload.conversation.unreadCount,
        );
      },
    );

    const unsubscribeLifecycle = subscribeToChatSocketLifecycle(event => {
      if (event.type === 'connected') {
        hydrateUnreadState().catch(() => {
          resetUnread();
        });
      }
    });

    const interactionTask = InteractionManager.runAfterInteractions(() => {
      hydrateUnreadState().catch(() => {
        resetUnread();
      });
    });

    return () => {
      active = false;
      interactionTask.cancel();
      unsubscribeMessageNew();
      unsubscribeConversationUpdate();
      unsubscribeLifecycle();
    };
  }, [hydrateUnread, resetUnread, upsertConversationUnread]);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: event => {
      const currentY = event.contentOffset.y;
      const diff = currentY - lastScrollY.value;

      scrollY.value = currentY;

      if (diff > 5 && currentY > HEADER_HEIGHT) {
        isHeaderVisible.value = 0;
      } else if (diff < -5) {
        isHeaderVisible.value = 1;
      }

      lastScrollY.value = currentY;
    },
    onEndDrag: () => {
      isHeaderVisible.value = 1;
    },
    onMomentumEnd: () => {
      isHeaderVisible.value = 1;
    },
  });

  const headerAnimatedStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateY:
          isHeaderVisible.value === 1 ? 0 : -HEADER_HEIGHT - insets.top,
      },
    ],
    opacity: isHeaderVisible.value,
  }));

  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: ViewToken[] }) => {
      const focusedItem = viewableItems.find(item => item.isViewable);
      const nextVisible = (focusedItem || viewableItems[0])?.item as
        | Post
        | undefined;
      setActivePostUrl(getActiveMediaUrl(nextVisible));
    },
  ).current;

  const viewabilityConfig = useRef({
    itemVisiblePercentThreshold: 80,
    minimumViewTime: 150,
  }).current;

  const handleOpenProfileFromPost = useCallback(
    (post: Post) => {
      const targetFirebaseUid = post.user?.firebaseUid;
      const currentFirebaseUid = auth().currentUser?.uid;

      if (
        targetFirebaseUid &&
        currentFirebaseUid &&
        targetFirebaseUid === currentFirebaseUid
      ) {
        navigation.navigate('MainTabs', {screen: 'Profile'});
        return;
      }

      navigation.navigate('UserProfile', {
        userId: post.user?.id,
        firebaseUid: targetFirebaseUid,
        displayName: post.user?.displayName || post.user?.username,
      });
    },
    [navigation],
  );

  const renderItem: ListRenderItem<Post> = useCallback(
    ({ item, index }) => (
      <FeedItem
        item={item}
        index={index}
        scrollY={scrollY}
        themeMode={themeMode}
        handleLike={handleLike}
        handleBookmark={handleBookmark}
        setCommentsPost={setCommentsPost}
        setLikesPost={setLikesPost}
        handleOpenProfileFromPost={handleOpenProfileFromPost}
        setSharePost={setSharePost}
        highlightedPostId={highlightedPostId}
      />
    ),
    [
      handleBookmark,
      handleLike,
      handleOpenProfileFromPost,
      scrollY,
      highlightedPostId,
    ],
  );

  const keyExtractor = useCallback((item: Post) => item.id, []);
  const handleScrollToIndexFailed = useCallback<
    NonNullable<FlatListProps<Post>['onScrollToIndexFailed']>
  >(
    info => {
      const safeOffset = Math.max(0, info.averageItemLength * info.index);
      listRef.current?.scrollToOffset({ offset: safeOffset, animated: true });

      if (pendingScrollIndexRef.current === info.index) {
        return;
      }

      pendingScrollIndexRef.current = info.index;
      setTimeout(() => {
        listRef.current?.scrollToIndex({
          index: info.index,
          animated: true,
          viewPosition: 0.5,
        });
        pendingScrollIndexRef.current = null;
      }, 250);
    },
    [],
  );

  const onEndReached = useCallback(() => {
    loadMore();
  }, [loadMore]);

  const handleMessengerPress = useCallback(() => {
    navigation.navigate('Messenger', { participantUserId: undefined });
  }, [navigation]);

  const handleHeartPress = useCallback(() => {
    navigation.navigate('Notifications');
  }, [navigation]);

  const refreshControl = useMemo(
    () => (
      <RefreshControl
        refreshing={isRefreshing}
        onRefresh={refreshFeed}
        tintColor={Colors.accent.purple}
        colors={[Colors.accent.purple, Colors.accent.pink]}
        progressBackgroundColor="rgba(18,18,26,0.95)"
      />
    ),
    [isRefreshing, refreshFeed],
  );

  const bottomPad = NAV.height + NAV.bottomOffset + 12 + insets.bottom;
  const listHeader = useMemo(
    () => (
      <ListHeaderComponent
        topInset={insets.top}
        headerHeight={HEADER_HEIGHT}
      />
    ),
    [insets.top],
  );
  const listFooter = useMemo(
    () => <ListFooterComponent loading={isLoading && posts.length > 0} />,
    [isLoading, posts.length],
  );

  return (
    <View key={themeMode} style={styles.root}>
      <StatusBar
        translucent
        backgroundColor="transparent"
        barStyle={isDarkMode ? 'light-content' : 'dark-content'}
      />

      <Animated.View
        style={[
          styles.headerContainer,
          { paddingTop: insets.top },
          headerAnimatedStyle,
        ]}>
        <FeedHeader
          onSendPress={handleMessengerPress}
          onHeartPress={handleHeartPress}
          heartUnreadCount={unreadNotificationCount}
        />
      </Animated.View>

      {isLoading && posts.length === 0 ? (
        <View style={[styles.skeletonWrapper, { paddingTop: insets.top + HEADER_HEIGHT }]}>
          <FeedSkeleton />
        </View>
      ) : (
        <Animated.FlatList
          ref={listRef}
          data={posts}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          ListHeaderComponent={listHeader}
          ListFooterComponent={listFooter}
          refreshControl={refreshControl}
          onEndReached={onEndReached}
          onEndReachedThreshold={0.5}
          onScroll={scrollHandler}
          onScrollToIndexFailed={handleScrollToIndexFailed}
          scrollEventThrottle={16}
          onViewableItemsChanged={onViewableItemsChanged}
          viewabilityConfig={viewabilityConfig}
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: bottomPad },
          ]}
          showsVerticalScrollIndicator={false}
          removeClippedSubviews={Platform.OS === 'android'}
          maxToRenderPerBatch={4}
          windowSize={7}
          initialNumToRender={4}
          updateCellsBatchingPeriod={16}
        />
      )}

      <PostCommentsModal
        visible={Boolean(commentsPost)}
        post={commentsPost}
        onClose={() => setCommentsPost(null)}
        onPostUpdate={(postId, updater) => {
          updatePost(postId, updater);
          setCommentsPost(current =>
            current?.id === postId ? updater(current) : current,
          );
          setLikesPost(current =>
            current?.id === postId ? updater(current) : current,
          );
        }}
      />

      <PostLikesModal
        visible={Boolean(likesPost)}
        post={likesPost}
        onClose={() => setLikesPost(null)}
      />

      <ShareContentModal
        visible={Boolean(sharePost)}
        contentType="post"
        postId={sharePost?.id || ''}
        thumbnailUrl={sharePost?.media?.thumbnailUrl || sharePost?.imageUrl || sharePost?.mediaUrl || ''}
        mediaUrl={sharePost?.media?.secureUrl || sharePost?.mediaUrl || ''}
        caption={sharePost?.caption || ''}
        authorName={sharePost?.user?.displayName || ''}
        authorAvatar={sharePost?.user?.avatarUrl || ''}
        authorId={sharePost?.user?.id || ''}
        onClose={() => setSharePost(null)}
        onShareComplete={(newCount) => {
          if (sharePost) {
            updatePost(sharePost.id, (p) => ({ ...p, sharesCount: newCount }));
          }
        }}
      />
    </View>
  );

};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0D0D0F',
  },
  headerContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 100,
    backgroundColor: 'rgba(13,13,15,0.85)',
  },
  skeletonWrapper: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: 0,
  },
  listHeaderSpacer: {
    width: '100%',
  },
  footer: {
    paddingVertical: 20,
    alignItems: 'center',
  },
  highlightedCard: {
    borderWidth: 2,
    borderColor: Colors.accent.purple,
    borderRadius: 16,
    shadowColor: Colors.accent.purple,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
    elevation: 5,
  },
});