import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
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
import {useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import Animated, {useAnimatedScrollHandler, useSharedValue} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {MOCK_STORIES} from '../../data/mockData';
import {NAV} from '../../global/constants';
import {RootStackParamList} from '../../navigation/RootNavigator';
import {Colors} from '../../theme/colors';
import {Post} from '../../types';
import {PostCard} from '../../components/feed/PostCard';
import {FeedHeader} from '../../components/feed/FeedHeader';
import {DynamicBackground} from '../../components/feed/DynamicBackground';
import {FeedSkeleton} from '../../components/loaders/SkeletonLoader';
import {StoriesRow} from '../../components/stories/StoriesRow';
import {useFeed} from '../../hooks/useFeed';
import {useFeedStore} from '../../store/feedStore';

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

const ListFooterComponent = React.memo(({loading}: {loading: boolean}) =>
  loading ? (
    <View style={styles.footer}>
      <ActivityIndicator color={Colors.accent.purple} size="small" />
    </View>
  ) : null,
);

export const HomeScreen: React.FC = () => {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const setActivePostUrl = useFeedStore(store => store.setActivePostUrl);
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
  }, [loadFeed]);

  const scrollY = useSharedValue(0);
  const scrollHandler = useAnimatedScrollHandler({
    onScroll: event => {
      scrollY.value = event.contentOffset.y;
    },
  });

  const onViewableItemsChanged = useRef(
    ({viewableItems}: {viewableItems: ViewToken[]}) => {
      if (!viewableItems.length) {
        return;
      }

      const nextVisible = viewableItems.find(item => item.isViewable)?.item as Post | undefined;
      setActivePostUrl(nextVisible?.imageUrl || null);
    },
  ).current;

  const viewabilityConfig = useRef({
    itemVisiblePercentThreshold: 60,
    minimumViewTime: 120,
  }).current;

  const renderItem: ListRenderItem<Post> = useCallback(
    ({item}) => (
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


  const handleMessengerPress = useCallback(() => {
    navigation
      .getParent<NativeStackNavigationProp<RootStackParamList>>()
      ?.navigate('Messenger');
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
          onEndReachedThreshold={0.35}
          onScroll={scrollHandler}
          scrollEventThrottle={16}
          onViewableItemsChanged={onViewableItemsChanged}
          viewabilityConfig={viewabilityConfig}
          contentContainerStyle={[styles.listContent, {paddingBottom: bottomPad}]}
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
