// ─────────────────────────────────────────────
//  HomeScreen — Main feed screen
// ─────────────────────────────────────────────
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import auth from '@react-native-firebase/auth';
import {
  ActivityIndicator,
  ListRenderItem,
  RefreshControl,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Animated, {
  useSharedValue,
  useAnimatedScrollHandler,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Post } from '../../types';
import { useFeed } from '../../hooks/useFeed';
import { useFeedStore } from '../../store/feedStore';
import { MOCK_STORIES } from '../../data/mockData';
import { NAV } from '../../global/constants';
import { RootStackParamList } from '../../navigation/RootNavigator';

import { FeedHeader } from '../../components/feed/FeedHeader';
import { StoriesRow } from '../../components/stories/StoriesRow';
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

// ── List header: Header + Stories ───────────────
type ListHeaderComponentProps = {
  onMessengerPress: () => void;
  topInset: number;
};

const ListHeaderComponent = React.memo(
  ({
    onMessengerPress,
    topInset,
  }: ListHeaderComponentProps) => (
    <View style={[styles.listHeader, {paddingTop: topInset}]}>
      <FeedHeader onSendPress={onMessengerPress} />
      <StoriesRow stories={MOCK_STORIES} />
      <View style={styles.separator} />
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

export const HomeScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const insets = useSafeAreaInsets();
  const setActivePostUrl = useFeedStore(store => store.setActivePostUrl);
  const updatePost = useFeedStore(store => store.updatePost);
  const { hydrateUnread, upsertConversationUnread, resetUnread } = useChatStore();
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

  const scrollY = useSharedValue(0);
  const scrollHandler = useAnimatedScrollHandler({
    onScroll: event => {
      scrollY.value = event.contentOffset.y;
    },
  });

  const onViewableItemsChanged = useCallback(({ viewableItems }: any) => {
    if (viewableItems.length > 0) {
      // Prioritize an item that is fully visible, or fallback to the first visible
      const activeItem = viewableItems.find((v: any) => v.isViewable)?.item || viewableItems[0].item;
      const resolvedMediaType = activeItem?.media?.resourceType || activeItem?.mediaType;
      const activeMediaUri =
        resolvedMediaType === 'video'
          ? activeItem?.media?.secureUrl || activeItem?.mediaUrl || null
          : activeItem?.media?.secureUrl || activeItem?.imageUrl || activeItem?.mediaUrl || null;
      setActivePostUrl(activeMediaUri);
    }
  }, [setActivePostUrl]);

  const viewabilityConfig = useRef({
    itemVisiblePercentThreshold: 80,
    minimumViewTime: 150,
  }).current;

  const renderItem: ListRenderItem<Post> = useCallback(
    ({ item }) => (
        <PostCard
          post={item}
          scrollY={scrollY}
          onLike={handleLike}
          onBookmark={handleBookmark}
          onCommentPress={post => setCommentsPost(post)}
          onLikesPress={post => setLikesPost(post)}
        />
    ),
    [handleBookmark, handleLike, scrollY],
  );

  const keyExtractor = useCallback((item: Post) => item.id, []);
  const onEndReached = useCallback(() => {
    loadMore();
  }, [loadMore]);


  const handleMessengerPress = useCallback(() => {
    navigation.navigate('Messenger');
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

  return (
    <View style={styles.root}>
      {/* <DynamicBackground /> */}
      <StatusBar translucent backgroundColor="transparent" barStyle="light-content" />

      {isLoading && posts.length === 0 ? (
        <View style={[styles.skeletonWrapper, {paddingTop: insets.top}]}>
          <FeedHeader onSendPress={handleMessengerPress} />
          <FeedSkeleton />
        </View>
      ) : (
        <Animated.FlatList
          data={posts}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          ListHeaderComponent={
            <ListHeaderComponent
              onMessengerPress={handleMessengerPress}
              topInset={insets.top}
            />
          }
          ListFooterComponent={<ListFooterComponent loading={isLoading && posts.length > 0} />}
          refreshControl={refreshControl}
          onEndReached={onEndReached}
          onEndReachedThreshold={0.5}
          onScroll={scrollHandler}
          scrollEventThrottle={16}
          onViewableItemsChanged={onViewableItemsChanged}
          viewabilityConfig={viewabilityConfig}
          contentContainerStyle={[styles.listContent, { paddingBottom: bottomPad }]}
          showsVerticalScrollIndicator={false}
          // Performance optimizations
          removeClippedSubviews={false} // Disabled to prevent potential crashes on Android
          maxToRenderPerBatch={3}
          windowSize={5}
          initialNumToRender={3}
          updateCellsBatchingPeriod={50}
          getItemLayout={(_data, index) => ({
            length: 500, // Approximate height of a PostCard
            offset: 500 * index,
            index,
          })}
        />
      )}

      <PostCommentsModal
        visible={Boolean(commentsPost)}
        post={commentsPost}
        onClose={() => setCommentsPost(null)}
        onPostUpdate={(postId, updater) => {
          updatePost(postId, updater);
          setCommentsPost(current => (current?.id === postId ? updater(current) : current));
          setLikesPost(current => (current?.id === postId ? updater(current) : current));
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
