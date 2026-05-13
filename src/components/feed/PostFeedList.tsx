import {useNavigation} from '@react-navigation/native';
import {type NativeStackNavigationProp} from '@react-navigation/native-stack';
import React, {useCallback, useEffect, useMemo, useRef} from 'react';
import {
  ActivityIndicator,
  FlatList,
  ListRenderItem,
  Pressable,
  RefreshControl,
  StatusBar,
  StyleSheet,
  Text,
  View,
  type ViewToken,
} from 'react-native';
import Animated, {useAnimatedScrollHandler, useSharedValue} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Svg, {Path} from 'react-native-svg';
import {useTheme} from '../../context/ThemeContext';
import {type RootStackParamList} from '../../navigation/RootNavigator';
import {useFeedStore} from '../../store/feedStore';
import {Colors, Fonts, spacing} from '../../theme';
import {type Post} from '../../types';
import {PostCard} from './PostCard';

const getActiveMediaUrl = (post?: Post) => {
  if (!post) {
    return null;
  }

  if (post.media?.resourceType === 'video') {
    return post.media.secureUrl || post.mediaUrl || post.imageUrl || null;
  }

  return post.imageUrl || post.media?.secureUrl || post.mediaUrl || null;
};

type PostFeedListProps = {
  emptyText: string;
  emptyTitle: string;
  loading: boolean;
  loadingText: string;
  loadingMore: boolean;
  message: string | null;
  onBookmark: (id: string) => void;
  onCommentPress?: (post: Post) => void;
  onLike: (id: string) => void;
  onLoadMore: () => void;
  onLikesPress?: (post: Post) => void;
  onMenuPress?: (post: Post) => void;
  onRefresh: () => void;
  showMenu?: boolean;
  posts: Post[];
  refreshing: boolean;
  title: string;
  initialPostId?: string;
};

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const BackIcon = React.memo(() => (
  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
    <Path
      d="M15 18l-6-6 6-6"
      stroke={Colors.text.primary}
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
));

export const PostFeedList: React.FC<PostFeedListProps> = React.memo(({
  emptyText,
  emptyTitle,
  loading,
  loadingText,
  loadingMore,
  message,
  onBookmark,
  onCommentPress,
  onLike,
  onLoadMore,
  onLikesPress,
  onMenuPress,
  onRefresh,
  showMenu = false,
  posts,
  refreshing,
  title,
  initialPostId,
}) => {
  const {isDarkMode, themeMode} = useTheme();
  const navigation = useNavigation<NavigationProp>();
  const insets = useSafeAreaInsets();
  const scrollY = useSharedValue(0);
  const {setActivePostUrl} = useFeedStore();
  const listRef = useRef<FlatList<Post>>(null);
  const hasAppliedInitialScrollRef = useRef(false);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: event => {
      scrollY.value = event.contentOffset.y;
    },
  });

  const onViewableItemsChanged = useCallback(
    ({viewableItems}: {viewableItems: ViewToken[]}) => {
      if (!viewableItems.length) {
        return;
      }

      const activeItem =
        viewableItems.find(item => item.isViewable)?.item || viewableItems[0]?.item;
      const activePost = activeItem as Post | undefined;

      setActivePostUrl(getActiveMediaUrl(activePost));
    },
    [setActivePostUrl],
  );

  const handleGoBack = useCallback(() => {
    navigation.goBack();
  }, [navigation]);

  const keyExtractor = useCallback((item: Post) => item.id, []);

  const renderItem = useCallback<ListRenderItem<Post>>(
    ({item}) => (
      <PostCard
        post={item}
        scrollY={scrollY}
        onLike={onLike}
        onBookmark={onBookmark}
        onCommentPress={onCommentPress}
        onLikesPress={onLikesPress}
        onMenuPress={onMenuPress}
        showMenu={showMenu}
      />
    ),
    [onBookmark, onCommentPress, onLike, onLikesPress, onMenuPress, scrollY, showMenu],
  );

  const refreshControl = useMemo(
    () => (
      <RefreshControl
        refreshing={refreshing}
        onRefresh={onRefresh}
        tintColor={Colors.accent.purple}
        colors={[Colors.accent.purple, Colors.accent.pink]}
        progressBackgroundColor="rgba(18,18,26,0.95)"
      />
    ),
    [onRefresh, refreshing],
  );

  const contentContainerStyle = useMemo(
    () => ({
      paddingTop: insets.top + 76,
      paddingBottom: insets.bottom + spacing.xl,
    }),
    [insets.bottom, insets.top],
  );

  const listEmptyComponent = useMemo(
    () => (
      <View style={styles.emptyWrap}>
        <Text style={styles.emptyTitle}>{emptyTitle}</Text>
        <Text style={styles.emptyText}>{emptyText}</Text>
      </View>
    ),
    [emptyText, emptyTitle],
  );

  const listFooterComponent = useMemo(
    () =>
      loadingMore ? (
        <View style={styles.footer}>
          <ActivityIndicator color={Colors.accent.purple} size="small" />
        </View>
      ) : (
        <View style={styles.footerSpacer} />
      ),
    [loadingMore],
  );

  useEffect(() => {
    hasAppliedInitialScrollRef.current = false;
  }, [initialPostId]);

  useEffect(() => {
    if (!initialPostId || hasAppliedInitialScrollRef.current || posts.length === 0) {
      return;
    }

    const index = posts.findIndex(post => post.id === initialPostId);

    if (index < 0) {
      return;
    }

    hasAppliedInitialScrollRef.current = true;
    requestAnimationFrame(() => {
      listRef.current?.scrollToIndex({
        index,
        animated: false,
        viewPosition: 0,
      });
    });
  }, [initialPostId, posts]);

  if (loading && posts.length === 0) {
    return (
      <View style={styles.root}>
        <StatusBar
          translucent
          backgroundColor="transparent"
          barStyle={isDarkMode ? 'light-content' : 'dark-content'}
        />
        <View style={[styles.header, {paddingTop: insets.top}]}>
          <Pressable style={styles.backButton} onPress={handleGoBack}>
            <BackIcon />
          </Pressable>
          <Text style={styles.title}>{title}</Text>
          <View style={styles.headerSpacer} />
        </View>
        <View style={styles.loadingWrap}>
          <ActivityIndicator color={Colors.accent.purple} size="large" />
          <Text style={styles.loadingText}>{loadingText}</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <StatusBar
        translucent
        backgroundColor="transparent"
        barStyle={isDarkMode ? 'light-content' : 'dark-content'}
      />

      <View style={[styles.header, {paddingTop: insets.top}]}>
        <Pressable style={styles.backButton} onPress={handleGoBack}>
          <BackIcon />
        </Pressable>
        <Text style={styles.title}>{title}</Text>
        <View style={styles.headerSpacer} />
      </View>

      {message && posts.length === 0 ? (
        <View style={styles.emptyWrap}>
          <Text style={styles.emptyTitle}>{emptyTitle}</Text>
          <Text style={styles.emptyText}>{message}</Text>
        </View>
      ) : (
        <Animated.FlatList
          ref={listRef}
          data={posts}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          onScroll={scrollHandler}
          scrollEventThrottle={16}
          onEndReached={onLoadMore}
          onEndReachedThreshold={0.5}
          onViewableItemsChanged={onViewableItemsChanged}
          viewabilityConfig={viewabilityConfig}
          refreshControl={refreshControl}
          contentContainerStyle={contentContainerStyle}
          ListEmptyComponent={listEmptyComponent}
          ListFooterComponent={listFooterComponent}
          showsVerticalScrollIndicator={false}
          removeClippedSubviews
          maxToRenderPerBatch={4}
          windowSize={7}
          initialNumToRender={4}
          updateCellsBatchingPeriod={16}
          onScrollToIndexFailed={info => {
            requestAnimationFrame(() => {
              listRef.current?.scrollToIndex({
                index: info.index,
                animated: false,
                viewPosition: 0,
              });
            });
          }}
        />
      )}
    </View>
  );
});

const viewabilityConfig = {
  itemVisiblePercentThreshold: 50,
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.bg.primary,
  },
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    height: 76,
    paddingHorizontal: spacing.base,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    color: Colors.text.primary,
    fontSize: Fonts.size.xxl,
    fontWeight: Fonts.weight.bold,
  },
  headerSpacer: {
    width: 44,
    height: 44,
  },
  loadingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  loadingText: {
    color: Colors.text.secondary,
    fontSize: Fonts.size.base,
  },
  emptyWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  emptyTitle: {
    color: Colors.text.primary,
    fontSize: Fonts.size.xxl,
    fontWeight: Fonts.weight.bold,
    marginBottom: spacing.sm,
  },
  emptyText: {
    color: Colors.text.secondary,
    fontSize: Fonts.size.base,
    textAlign: 'center',
    lineHeight: 22,
  },
  footer: {
    paddingVertical: spacing.lg,
    alignItems: 'center',
  },
  footerSpacer: {
    height: spacing.lg,
  },
});
