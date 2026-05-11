import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import auth from '@react-native-firebase/auth';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {type NativeStackNavigationProp} from '@react-navigation/native-stack';
import {
  ActivityIndicator,
  Platform,
  RefreshControl,
  StatusBar,
  StyleSheet,
  View,
  type ListRenderItem,
  type ViewToken,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Animated, {
  useAnimatedStyle,
  useAnimatedScrollHandler,
  useSharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Post } from '../../types';
import { useFeed } from '../../hooks/useFeed';
import { useFeedStore } from '../../store/feedStore';
import { NAV } from '../../global/constants';
import { RootStackParamList } from '../../navigation/RootNavigator';

import { FeedHeader } from '../../components/feed/FeedHeader';
import { UserDiscoverRow } from '../../components/feed/UserDiscoverRow';
import { PostCard } from '../../components/feed/PostCard';
import { PostCommentsModal } from '../../components/feed/PostCommentsModal';
import { PostLikesModal } from '../../components/feed/PostLikesModal';
import { FeedSkeleton } from '../../components/loaders/SkeletonLoader';
// import { DynamicBackground } from '../../components/feed/DynamicBackground';

import {
  ensureChatSocketConnected,
  subscribeToChatSocketEvent,
  subscribeToChatSocketLifecycle,
  syncUnreadConversations,
  type ConversationUpdatePayload,
  type RealtimeMessagePayload,
} from '../../services/chatmessaging/chatSocketManager';
import { CHAT_SOCKET_EVENTS } from '../../services/chatmessaging/socketEvents';
import { Colors } from '../../theme/colors';
import { useChatStore } from '../../store/chatStore';

// ── List header: Stories ───────────────────────
type ListHeaderComponentProps = {
import Animated, {
  useAnimatedScrollHandler,
  useSharedValue,
} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {FeedHeader} from '../../components/feed/FeedHeader';
import {PostCard} from '../../components/feed/PostCard';
import {PostCommentsModal} from '../../components/feed/PostCommentsModal';
import {PostLikesModal} from '../../components/feed/PostLikesModal';
import {FeedSkeleton} from '../../components/loaders/SkeletonLoader';
import {StoriesRow} from '../../components/stories/StoriesRow';
import {MOCK_STORIES} from '../../data/mockData';
import {NAV} from '../../global/constants';
import {useFeed} from '../../hooks/useFeed';
import {type RootStackParamList} from '../../navigation/RootNavigator';
import {ensureChatSocketConnected, subscribeToChatSocketEvent, subscribeToChatSocketLifecycle, syncUnreadConversations, type ConversationUpdatePayload, type RealtimeMessagePayload} from '../../services/chatmessaging/chatSocketManager';
import {CHAT_SOCKET_EVENTS} from '../../services/chatmessaging/socketEvents';
import {fetchIncomingFriendRequestCount} from '../../services/friends';
import {useChatStore} from '../../store/chatStore';
import {useFeedStore} from '../../store/feedStore';
import {useNotificationStore} from '../../store/notificationStore';
import {Colors} from '../../theme/colors';
import {type Post} from '../../types';

type ListHeaderComponentProps = {
  onMessengerPress: () => void;
  onHeartPress: () => void;
  heartUnreadCount: number;
  topInset: number;
  headerHeight: number;
};

const ListHeaderComponent = React.memo(
  ({ topInset, headerHeight }: ListHeaderComponentProps) => (
    <View style={[styles.listHeader, { paddingTop: topInset + headerHeight }]}>
      <UserDiscoverRow />
  ({
    onMessengerPress,
    onHeartPress,
    heartUnreadCount,
    topInset,
  }: ListHeaderComponentProps) => (
    <View style={[styles.listHeader, {paddingTop: topInset}]}>
      <FeedHeader
        onSendPress={onMessengerPress}
        onHeartPress={onHeartPress}
        heartUnreadCount={heartUnreadCount}
      />
      <StoriesRow stories={MOCK_STORIES} />
      <View style={styles.separator} />
    </View>
  ),
);

const ListFooterComponent = React.memo(({loading}: {loading: boolean}) =>
  loading ? (
    <View style={styles.footer}>
      <ActivityIndicator color={Colors.accent.purple} size="small" />
    </View>
  ) : null,
);

const HEADER_HEIGHT = 56;

export const HomeScreen: React.FC = () => {
  const listRef = useRef<Animated.FlatList<Post>>(null);
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const insets = useSafeAreaInsets();
  const scrollY = useSharedValue(0);
  const lastScrollY = useSharedValue(0);
  const isHeaderVisible = useSharedValue(1);

  const setActivePostUrl = useFeedStore(store => store.setActivePostUrl);
  const updatePost = useFeedStore(store => store.updatePost);
  const {hydrateUnread, upsertConversationUnread, resetUnread} = useChatStore();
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

  useEffect(() => {
    loadFeed();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Handle Home Tab Re-tap: Scroll to Top & Refresh ──
  useEffect(() => {
    const unsubscribe = navigation.addListener('tabPress' as any, () => {
      const isFocused = navigation.isFocused();
      
      // If we're already on the Home screen, scroll to top and refresh
      if (isFocused) {
        listRef.current?.scrollToOffset({ offset: 0, animated: true });
        
        // Slight delay to allow scroll to start before refresh indicator appears
        setTimeout(() => {
          refreshFeed();
        }, 150);
      }
    });

    return unsubscribe;
  }, [navigation, refreshFeed]);
  useFocusEffect(
    useCallback(() => {
      let active = true;

      const loadFriendRequestCount = async () => {
        const currentUser = auth().currentUser;

        if (!currentUser) {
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

      loadFriendRequestCount().catch(() => {});

      return () => {
        active = false;
      };
    }, [setPendingFriendRequestCount]),
  );

  useEffect(() => {
    let active = true;

    const hydrateUnreadState = async () => {
      try {
        const currentUser = auth().currentUser;
        if (!currentUser) {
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

    hydrateUnreadState().catch(() => {
      resetUnread();
    });

    return () => {
      active = false;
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

      // Instant Hide if scrolling down
      if (diff > 5 && currentY > HEADER_HEIGHT) {
        isHeaderVisible.value = 0;
      } 
      // Instant Show if scrolling up
      else if (diff < -5) {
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
    transform: [{ translateY: isHeaderVisible.value === 1 ? 0 : -HEADER_HEIGHT - insets.top }],
    opacity: isHeaderVisible.value,
  }));

  const onViewableItemsChanged = useRef(
    ({viewableItems}: {viewableItems: ViewToken[]}) => {
      if (!viewableItems.length) {
        return;
      }

      const focusedItem = viewableItems.find(item => item.isViewable);
      const nextVisible = (focusedItem || viewableItems[0])?.item as
        | Post
        | undefined;
      setActivePostUrl(nextVisible?.imageUrl || null);
    },
  ).current;

  const viewabilityConfig = useRef({
    itemVisiblePercentThreshold: 80,
    minimumViewTime: 150,
  }).current;

  const handleOpenProfileFromPost = useCallback(
    (post: Post) => {
      const targetFirebaseUid = post.user.firebaseUid;
      const currentFirebaseUid = auth().currentUser?.uid;

      if (
        targetFirebaseUid &&
        currentFirebaseUid &&
        targetFirebaseUid === currentFirebaseUid
      ) {
        navigation.navigate('Profile');
        return;
      }

      navigation.navigate('UserProfile', {
        userId: post.user.id,
        firebaseUid: targetFirebaseUid,
        displayName: post.user.displayName || post.user.username,
      });
    },
    [navigation],
  );

  const renderItem: ListRenderItem<Post> = useCallback(
    ({item}) => (
      <PostCard
        post={item}
        scrollY={scrollY}
        onLike={handleLike}
        onBookmark={handleBookmark}
        onCommentPress={post => setCommentsPost(post)}
        onLikesPress={post => setLikesPost(post)}
        onPressProfile={handleOpenProfileFromPost}
      />
    ),
    [handleBookmark, handleLike, scrollY],
  );

  const keyExtractor = useCallback((item: Post) => item.id, []);

  const onEndReached = useCallback(() => {
    loadMore();
  }, [loadMore]);

  const handleMessengerPress = useCallback(() => {
    navigation.navigate('Messenger', {participantUserId: undefined});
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
        onMessengerPress={handleMessengerPress}
        onHeartPress={handleHeartPress}
        heartUnreadCount={pendingFriendRequestCount}
        topInset={insets.top}
        headerHeight={HEADER_HEIGHT}
      />
    ),
    [insets.top],
    [
      handleHeartPress,
      handleMessengerPress,
      insets.top,
      pendingFriendRequestCount,
    ],
  );

  const listFooter = useMemo(
    () => <ListFooterComponent loading={isLoading && posts.length > 0} />,
    [isLoading, posts.length],
  );

  return (
    <View style={styles.root}>
      <StatusBar
        translucent
        backgroundColor="transparent"
        barStyle="light-content"
      />

      <Animated.View style={[styles.headerContainer, { paddingTop: insets.top }, headerAnimatedStyle]}>
        <FeedHeader onSendPress={handleMessengerPress} onHeartPress={handleHeartPress} />
      </Animated.View>

      {isLoading && posts.length === 0 ? (
        <View style={[styles.skeletonWrapper, {paddingTop: insets.top + HEADER_HEIGHT}]}>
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
          scrollEventThrottle={16}
          onViewableItemsChanged={onViewableItemsChanged}
          viewabilityConfig={viewabilityConfig}
          contentContainerStyle={[
            styles.listContent,
            {paddingBottom: bottomPad},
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
  listHeader: {
    marginBottom: 6,
  },
  separator: {
    marginHorizontal: 16,
    height: 0.5,
    backgroundColor: 'rgba(255,255,255,0.08)',
    marginBottom: 8,
  },
  footer: {
    paddingVertical: 20,
    alignItems: 'center',
  },
});


