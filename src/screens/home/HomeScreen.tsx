// ─────────────────────────────────────────────
//  HomeScreen — Main feed screen
// ─────────────────────────────────────────────
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import auth from '@react-native-firebase/auth';
import {
  ActivityIndicator,
  ListRenderItem,
  Pressable,
  RefreshControl,
  StatusBar,
  StyleSheet,
  Text,
  View,
  ViewToken,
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
import { FeedSkeleton } from '../../components/loaders/SkeletonLoader';
import { DynamicBackground } from '../../components/feed/DynamicBackground';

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
  onHeartPress: () => void;
  onMessengerPress: () => void;
  onSignOut: () => void;
  showSignOut: boolean;
  signingOut: boolean;
  topInset: number;
};

const ListHeaderComponent = React.memo(
  ({
    onHeartPress,
    onMessengerPress,
    onSignOut,
    showSignOut,
    signingOut,
    topInset,
  }: ListHeaderComponentProps) => (
    <View style={[styles.listHeader, { paddingTop: topInset }]}>
      <FeedHeader onHeartPress={onHeartPress} onSendPress={onMessengerPress} />
      {showSignOut ? (
        <View style={styles.signOutWrap}>
          <Pressable
            style={[styles.signOutButton, signingOut && styles.signOutButtonDisabled]}
            accessibilityLabel="Sign out"
            accessibilityRole="button"
            onPress={onSignOut}
            disabled={signingOut}>
            {signingOut ? (
              <ActivityIndicator color={Colors.text.primary} size="small" />
            ) : (
              <Text style={styles.signOutText}>Sign Out</Text>
            )}
          </Pressable>
        </View>
      ) : null}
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

type HomeScreenProps = {
  onSignOut: () => Promise<void>;
};

export const HomeScreen: React.FC<HomeScreenProps> = ({ onSignOut }) => {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const insets = useSafeAreaInsets();
  const [showSignOut, setShowSignOut] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const setActivePostUrl = useFeedStore(store => store.setActivePostUrl);
  const { hydrateUnread, upsertConversationUnread, resetUnread } = useChatStore();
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
    itemVisiblePercentThreshold: 60,
    minimumViewTime: 120,
  }).current;

  const renderItem: ListRenderItem<Post> = useCallback(
    ({ item }) => (
      <PostCard
        post={item}
        scrollY={scrollY}
        onLike={handleLike}
        onBookmark={handleBookmark}
      />
    ),
    [handleBookmark, handleLike, scrollY],
  );

  const keyExtractor = useCallback((item: Post) => item.id, []);
  const onEndReached = useCallback(() => {
    loadMore();
  }, [loadMore]);

  const handleHeartPress = useCallback(() => {
    setShowSignOut(visible => !visible);
  }, []);

  const handleSignOut = useCallback(async () => {
    setSigningOut(true);

    try {
      await onSignOut();
    } finally {
      setSigningOut(false);
    }
  }, [onSignOut]);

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
      <DynamicBackground />
      <StatusBar translucent backgroundColor="transparent" barStyle="light-content" />

      {isLoading && posts.length === 0 ? (
        <View style={[styles.skeletonWrapper, { paddingTop: insets.top }]}>
          <FeedHeader onHeartPress={handleHeartPress} onSendPress={handleMessengerPress} />
          <FeedSkeleton />
        </View>
      ) : (
        <Animated.FlatList
          data={posts}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          ListHeaderComponent={
            <ListHeaderComponent
              onHeartPress={handleHeartPress}
              onMessengerPress={handleMessengerPress}
              onSignOut={handleSignOut}
              showSignOut={showSignOut}
              signingOut={signingOut}
              topInset={insets.top}
            />
          }
          ListFooterComponent={<ListFooterComponent loading={isLoading && posts.length > 0} />}
          refreshControl={refreshControl}
          onEndReached={onEndReached}
          onEndReachedThreshold={0.35}
          onScroll={scrollHandler}
          scrollEventThrottle={16}
          onViewableItemsChanged={onViewableItemsChanged}
          viewabilityConfig={viewabilityConfig}
          contentContainerStyle={[styles.listContent, { paddingBottom: bottomPad }]}
          showsVerticalScrollIndicator={false}
          removeClippedSubviews
          maxToRenderPerBatch={4}
          windowSize={7}
          initialNumToRender={4}
          updateCellsBatchingPeriod={16}
        />
      )}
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
  signOutWrap: {
    alignItems: 'flex-end',
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 4,
  },
  signOutButton: {
    minWidth: 104,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
    backgroundColor: Colors.accent.purple,
    borderWidth: 1,
    borderColor: Colors.accent.purpleLight,
  },
  signOutButtonDisabled: {
    opacity: 0.7,
  },
  signOutText: {
    color: Colors.text.primary,
    fontSize: 14,
    fontWeight: '700',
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
