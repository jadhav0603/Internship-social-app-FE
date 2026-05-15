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
import Animated, {
  Easing,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Svg, {Path} from 'react-native-svg';
import {useTheme} from '../../context/ThemeContext';
import {type RootStackParamList} from '../../navigation/RootNavigator';
import {useFeedStore} from '../../store/feedStore';
import {Colors, Fonts, Glass, spacing} from '../../theme';
import {type Post} from '../../types';
import {FeedSkeleton} from '../loaders/SkeletonLoader';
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
  onBackPress?: () => void;
  onCommentPress?: (post: Post) => void;
  onLike: (id: string) => void;
  onLoadMore: () => void;
  onLikesPress?: (post: Post) => void;
  onMenuPress?: (post: Post) => void;
  onPressProfile?: (post: Post) => void;
  onShare?: (post: Post) => void;
  onRefresh: () => void;
  showMenu?: boolean;
  posts: Post[];
  refreshing: boolean;
  title: string;
  initialPostId?: string;
  useAnimatedSearchResultHeader?: boolean;
  useFeedSkeleton?: boolean;
};

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;
const HEADER_HEIGHT = 76;
const HEADER_ANIMATION_CONFIG = {
  duration: 240,
  easing: Easing.out(Easing.cubic),
};
const HEADER_SCROLL_DELTA_THRESHOLD = 8;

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
  onBackPress,
  onCommentPress,
  onLike,
  onLoadMore,
  onLikesPress,
  onMenuPress,
  onPressProfile,
  onShare,
  onRefresh,
  showMenu = false,
  posts,
  refreshing,
  title,
  initialPostId,
  useAnimatedSearchResultHeader = false,
  useFeedSkeleton = false,
}) => {
  const {isDarkMode, themeMode} = useTheme();
  const navigation = useNavigation<NavigationProp>();
  const insets = useSafeAreaInsets();
  const scrollY = useSharedValue(0);
  const lastScrollY = useSharedValue(0);
  const headerTranslateY = useSharedValue(0);
  const isHeaderVisible = useSharedValue(true);
  const {setActivePostUrl} = useFeedStore();
  const listRef = useRef<FlatList<Post>>(null);
  const hasAppliedInitialScrollRef = useRef(false);
  const screenBackgroundColor = useMemo(
    () => StyleSheet.flatten(styles.root).backgroundColor ?? 'transparent',
    [],
  );
  const headerSurfaceStyle = useMemo(
    () =>
      useAnimatedSearchResultHeader
        ? styles.searchResultGlassHeader
        : {backgroundColor: screenBackgroundColor},
    [screenBackgroundColor, useAnimatedSearchResultHeader],
  );
  const headerContentInset = useMemo(
    () => insets.top + HEADER_HEIGHT,
    [insets.top],
  );

  const scrollHandler = useAnimatedScrollHandler({
    onBeginDrag: event => {
      lastScrollY.value = event.contentOffset.y;
    },
    onScroll: event => {
      const nextY = Math.max(event.contentOffset.y, 0);
      const deltaY = nextY - lastScrollY.value;

      scrollY.value = nextY;

      if (useAnimatedSearchResultHeader) {
        if (nextY <= 0) {
          if (!isHeaderVisible.value) {
            isHeaderVisible.value = true;
            headerTranslateY.value = withTiming(0, HEADER_ANIMATION_CONFIG);
          }
        } else if (deltaY > HEADER_SCROLL_DELTA_THRESHOLD && isHeaderVisible.value) {
          isHeaderVisible.value = false;
          headerTranslateY.value = withTiming(-HEADER_HEIGHT, HEADER_ANIMATION_CONFIG);
        } else if (deltaY < -HEADER_SCROLL_DELTA_THRESHOLD && !isHeaderVisible.value) {
          isHeaderVisible.value = true;
          headerTranslateY.value = withTiming(0, HEADER_ANIMATION_CONFIG);
        }
      }

      lastScrollY.value = nextY;
    },
    onEndDrag: event => {
      if (!useAnimatedSearchResultHeader) {
        return;
      }

      const velocityY = Math.abs(event.velocity?.y ?? 0);

      if (velocityY < 0.15 && !isHeaderVisible.value) {
        isHeaderVisible.value = true;
        headerTranslateY.value = withTiming(0, HEADER_ANIMATION_CONFIG);
      }
    },
    onMomentumEnd: () => {
      if (!useAnimatedSearchResultHeader || isHeaderVisible.value) {
        return;
      }

      isHeaderVisible.value = true;
      headerTranslateY.value = withTiming(0, HEADER_ANIMATION_CONFIG);
    },
  });

  const headerAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{translateY: headerTranslateY.value}],
  }));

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
    if (onBackPress) {
      onBackPress();
      return;
    }

    navigation.goBack();
  }, [navigation, onBackPress]);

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
        onPressProfile={onPressProfile}
        onShare={onShare}
        showMenu={showMenu}
      />
    ),
    [
      onBookmark,
      onCommentPress,
      onLike,
      onLikesPress,
      onMenuPress,
      onPressProfile,
      onShare,
      scrollY,
      showMenu,
    ],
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
      paddingTop: headerContentInset,
      paddingBottom: insets.bottom + spacing.xl,
    }),
    [headerContentInset, insets.bottom],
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
        viewOffset: useAnimatedSearchResultHeader ? headerContentInset : 0,
      });
    });
  }, [headerContentInset, initialPostId, posts, useAnimatedSearchResultHeader]);

  const header = (
    <Animated.View
      style={[
        styles.header,
        {paddingTop: insets.top},
        headerSurfaceStyle,
        useAnimatedSearchResultHeader ? headerAnimatedStyle : null,
      ]}>
      <Pressable style={styles.backButton} onPress={handleGoBack}>
        <BackIcon />
      </Pressable>
      <Text style={styles.title}>{title}</Text>
      <View style={styles.headerSpacer} />
    </Animated.View>
  );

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
        {useFeedSkeleton ? (
          <View style={[styles.skeletonWrap, {paddingTop: headerContentInset}]}>
            <FeedSkeleton />
          </View>
        ) : (
          <View style={styles.loadingWrap}>
            <ActivityIndicator color={Colors.accent.purple} size="large" />
            <Text style={styles.loadingText}>{loadingText}</Text>
          </View>
        )}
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

      {header}

      {message && posts.length === 0 ? (
        <View style={styles.emptyWrap}>
          <Text style={styles.emptyTitle}>{emptyTitle}</Text>
          <Text style={styles.emptyText}>{message}</Text>
        </View>
      ) : (
        <Animated.FlatList
          ref={listRef}
          data={posts}
          keyExtractor={item => item.id}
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
                viewOffset: useAnimatedSearchResultHeader ? headerContentInset : 0,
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
    height: HEADER_HEIGHT,
    paddingHorizontal: spacing.base,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  searchResultGlassHeader: {
    ...Glass.header,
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
  skeletonWrap: {
    flex: 1,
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
