import React, {memo, useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  RefreshControl,
  Text,
  View,
} from 'react-native';
import {useIsFocused} from '@react-navigation/native';
import {FlashList} from '@shopify/flash-list';
import Video from 'react-native-video';
import Svg, {Path} from 'react-native-svg';

import {colors} from '../../../theme';
import {ExploreItem} from '../explore.types';
import {SearchFadeImage} from './SearchFadeImage';
import styles from './exploreFeed.styles';

type ExploreFeedProps = {
  error: string | null;
  items: ExploreItem[];
  loading: boolean;
  loadingMore: boolean;
  onLoadMore: () => void;
  onPressPost: (item: ExploreItem) => void;
  onPressReel: (item: ExploreItem) => void;
  onRefresh: () => void;
  onRetry: () => void;
  onRetryLoadMore: () => void;
  onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
  paginationError: string | null;
  refreshing: boolean;
};

type ExploreSkeletonItem = {
  hasBadge?: boolean;
  id: string;
  isTextTile?: boolean;
  span: 1 | 2;
  aspectRatio: number;
  type: 'post' | 'reel';
  variant: 'compact' | 'tall' | 'hero';
};

const PlayBadge = memo(() => (
  <View style={styles.badge}>
    <Svg width={10} height={10} viewBox="0 0 12 12" fill="none">
      <Path d="M3 2.2L9.4 6 3 9.8V2.2z" fill="#F8FAFC" />
    </Svg>
    <Text style={styles.badgeText}>Reel</Text>
  </View>
));

const TextBadge = memo(() => (
  <View style={styles.badge}>
    <Text style={styles.badgeText}>Post</Text>
  </View>
));

const getPostVideoUri = (item: ExploreItem) => {
  const post = item.post;

  if (!post) {
    return '';
  }

  if (post.media?.resourceType === 'video') {
    return post.media.secureUrl || '';
  }

  if (post.mediaType === 'video' || post.postType === 'video') {
    return post.mediaUrl || '';
  }

  return '';
};

const getPosterUri = (item: ExploreItem) => {
  if (item.type === 'reel') {
    return item.reel?.thumbnailUrl || item.reel?.mediaUrl || item.imageUri || '';
  }

  return (
    item.post?.media?.thumbnailUrl ||
    item.post?.thumbnailUrl ||
    item.post?.imageUrl ||
    item.post?.mediaUrl ||
    item.imageUri ||
    ''
  );
};

const getVideoUri = (item: ExploreItem) =>
  item.type === 'reel' ? item.reel?.mediaUrl || '' : getPostVideoUri(item);

const isVideoTile = (item: ExploreItem) =>
  item.type === 'reel' || Boolean(getPostVideoUri(item));

const ExploreVideoPreview = memo(
  ({
    isVisible,
    posterUri,
    uri,
  }: {
    isVisible: boolean;
    posterUri?: string;
    uri: string;
  }) => {
    const [isReady, setIsReady] = useState(false);
    const [hasError, setHasError] = useState(false);

    useEffect(() => {
      setIsReady(false);
      setHasError(false);
    }, [uri]);

    const shouldShowPoster = !isReady || hasError;

    return (
      <View style={styles.mediaFrame}>
        <Video
          source={{uri}}
          style={styles.mediaFill}
          resizeMode="cover"
          repeat
          paused={!isVisible}
          muted={true}
          controls={false}
          playInBackground={false}
          playWhenInactive={false}
          ignoreSilentSwitch="ignore"
          useTextureView={true}
          onLoadStart={() => {
            setIsReady(false);
            setHasError(false);
          }}
          onLoad={() => {
            setIsReady(true);
            setHasError(false);
          }}
          onReadyForDisplay={() => {
            setIsReady(true);
            setHasError(false);
          }}
          onError={() => {
            setHasError(true);
          }}
        />
        {shouldShowPoster ? (
          <SearchFadeImage
            style={styles.mediaFill}
            tintColor="rgba(18, 70, 116, 0.22)"
            uri={posterUri}
          />
        ) : null}
      </View>
    );
  },
);

const ExploreTile = memo(
  ({
    isFocused,
    isVisible,
    item,
    onPressPost,
    onPressReel,
  }: {
    isFocused: boolean;
    isVisible: boolean;
    item: ExploreItem;
    onPressPost: (item: ExploreItem) => void;
    onPressReel: (item: ExploreItem) => void;
  }) => {
    const handlePress = React.useCallback(() => {
      if (item.type === 'reel') {
        onPressReel(item);
        return;
      }

      onPressPost(item);
    }, [item, onPressPost, onPressReel]);

    const tileStyle = useMemo(
      () => ({
        aspectRatio: item.aspectRatio,
      }),
      [item.aspectRatio],
    );

    const textTileStyle = useMemo(
      () => ({
        backgroundColor:
          item.post?.textStyle?.backgroundColor || 'rgba(56, 189, 248, 0.18)',
      }),
      [item.post?.textStyle?.backgroundColor],
    );

    const textColorStyle = useMemo(
      () => ({
        color: item.post?.textStyle?.textColor || colors.textPrimary,
      }),
      [item.post?.textStyle?.textColor],
    );
    const hasVideo = isVideoTile(item);
    const videoUri = getVideoUri(item);
    const posterUri = getPosterUri(item);
    const shouldPlay = isFocused && isVisible && hasVideo && Boolean(videoUri);

    return (
      <View style={styles.tileCell}>
        <Pressable
          onPress={handlePress}
          style={[
            styles.tile,
            tileStyle,
            !item.imageUri ? textTileStyle : null,
            item.span === 2 ? styles.heroTile : null,
          ]}>
          {hasVideo && videoUri ? (
            <>
              <ExploreVideoPreview
                isVisible={shouldPlay}
                posterUri={posterUri}
                uri={videoUri}
              />
              <View style={styles.tileOverlay} />
            </>
          ) : item.imageUri ? (
            <>
              <SearchFadeImage style={styles.tileImage} uri={item.imageUri} />
              <View style={styles.tileOverlay} />
            </>
          ) : (
            <View style={styles.textTileBody}>
              <Text numberOfLines={1} style={[styles.textTileKind, textColorStyle]}>
                {item.type === 'reel' ? 'Reel' : 'Post'}
              </Text>
              <Text
                numberOfLines={item.variant === 'hero' ? 5 : 4}
                style={[styles.textTileCaption, textColorStyle]}>
                {item.title}
              </Text>
            </View>
          )}

          {item.type === 'reel' ? <PlayBadge /> : item.post?.postType === 'text' ? <TextBadge /> : null}

          {item.imageUri ? (
            <View style={styles.tileMeta}>
              <Text numberOfLines={1} style={styles.tileTitle}>
                {item.title}
              </Text>
              {item.subtitle ? (
                <Text numberOfLines={1} style={styles.tileSubtitle}>
                  {item.subtitle}
                </Text>
              ) : null}
            </View>
          ) : null}
        </Pressable>
      </View>
    );
  },
);

const ExploreSkeleton = memo(() => {
  const shimmer = useRef(new Animated.Value(0)).current;
  const placeholders = useMemo(
    () => [
      {
        id: 'hero-0',
        span: 2,
        aspectRatio: 1.45,
        type: 'reel',
        variant: 'hero',
        hasBadge: true,
      },
      {
        id: 'tall-1',
        span: 1,
        aspectRatio: 0.76,
        type: 'reel',
        variant: 'tall',
        hasBadge: true,
      },
      {
        id: 'compact-2',
        span: 1,
        aspectRatio: 1.02,
        type: 'post',
        variant: 'compact',
      },
      {
        id: 'text-3',
        span: 2,
        aspectRatio: 1.85,
        type: 'post',
        variant: 'hero',
        isTextTile: true,
        hasBadge: true,
      },
      {
        id: 'compact-4',
        span: 1,
        aspectRatio: 1.08,
        type: 'post',
        variant: 'compact',
      },
      {
        id: 'tall-5',
        span: 1,
        aspectRatio: 0.8,
        type: 'reel',
        variant: 'tall',
        hasBadge: true,
      },
      {
        id: 'hero-6',
        span: 2,
        aspectRatio: 1.52,
        type: 'post',
        variant: 'hero',
      },
    ] as ExploreSkeletonItem[],
    [],
  );

  useEffect(() => {
    const animation = Animated.loop(
      Animated.timing(shimmer, {
        toValue: 1,
        duration: 1100,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );

    animation.start();
    return () => animation.stop();
  }, [shimmer]);

  const translateX = shimmer.interpolate({
    inputRange: [0, 1],
    outputRange: [-180, 260],
  });

  const renderSkeletonItem = React.useCallback(
    ({item}: {item: ExploreSkeletonItem}) => {
      const placeholderStyle = {
        aspectRatio: item.aspectRatio,
      };

      return (
        <View style={styles.tileCell}>
          <View
            style={[
              styles.tile,
              styles.skeletonTileCard,
              placeholderStyle,
              item.span === 2 ? styles.heroTile : null,
              item.isTextTile ? styles.skeletonTextTile : null,
            ]}>
            {item.hasBadge ? (
              <View
                style={[
                  styles.badge,
                  styles.skeletonBadgeShell,
                ]}>
                <View
                  style={[
                    styles.skeletonLine,
                    styles.skeletonBadgeLine,
                  ]}
                />
              </View>
            ) : null}

            {item.isTextTile ? (
              <View style={styles.textTileBody}>
                <View style={[styles.skeletonLine, styles.skeletonTextEyebrow]} />
                <View style={styles.skeletonTextTitleGroup}>
                  <View
                    style={[styles.skeletonLine, styles.skeletonTextTitleLong]}
                  />
                  <View
                    style={[styles.skeletonLine, styles.skeletonTextTitleShort]}
                  />
                </View>
              </View>
            ) : (
              <>
                <View style={styles.skeletonImageFill} />
                <View style={styles.tileOverlay} />
                <View style={styles.tileMeta}>
                  <View style={[styles.skeletonLine, styles.skeletonTitleLine]} />
                  <View
                    style={[styles.skeletonLine, styles.skeletonSubtitleLine]}
                  />
                </View>
              </>
            )}

            <Animated.View
              pointerEvents="none"
              style={[styles.shimmer, {transform: [{translateX}]}]}
            />
          </View>
        </View>
      );
    },
    [translateX],
  );

  return (
    <FlashList
      contentContainerStyle={styles.gridContent}
      data={placeholders}
      drawDistance={400}
      keyExtractor={item => item.id}
      masonry
      numColumns={2}
      overrideItemLayout={(layout, item) => {
        layout.span = item.span;
      }}
      removeClippedSubviews={false}
      renderItem={renderSkeletonItem}
      scrollEnabled={false}
      showsVerticalScrollIndicator={false}
    />
  );
});

const StateCard = memo(
  ({
    actionLabel,
    description,
    onPress,
    title,
  }: {
    actionLabel: string;
    description: string;
    onPress: () => void;
    title: string;
  }) => (
    <Pressable onPress={onPress} style={styles.card}>
      <Text style={styles.cardTitle}>{title}</Text>
      <Text style={styles.cardDescription}>{description}</Text>
      <Text style={styles.cardAction}>{actionLabel}</Text>
    </Pressable>
  ),
);

const ExploreFeedComponent = ({
  error,
  items,
  loading,
  loadingMore,
  onLoadMore,
  onPressPost,
  onPressReel,
  onRefresh,
  onRetry,
  onRetryLoadMore,
  onScroll,
  paginationError,
  refreshing,
}: ExploreFeedProps) => {
  const isFocused = useIsFocused();
  const [visibleItemIds, setVisibleItemIds] = useState<Record<string, true>>({});
  const refreshControl = useMemo(
    () => (
      <RefreshControl
        colors={[colors.accentStrong]}
        onRefresh={onRefresh}
        progressBackgroundColor={colors.background}
        refreshing={refreshing}
        tintColor={colors.accentStrong}
      />
    ),
    [onRefresh, refreshing],
  );
  const viewabilityConfig = useMemo(
    () => ({
      itemVisiblePercentThreshold: 55,
    }),
    [],
  );
  const handleViewableItemsChanged = useCallback(
    ({
      viewableItems,
    }: {
      viewableItems: Array<{item?: ExploreItem; isViewable?: boolean}>;
    }) => {
      const nextVisibleIds: Record<string, true> = {};

      viewableItems.forEach(viewableItem => {
        if (viewableItem.isViewable !== false && viewableItem.item?.id) {
          nextVisibleIds[viewableItem.item.id] = true;
        }
      });

      setVisibleItemIds(currentVisibleIds => {
        const currentKeys = Object.keys(currentVisibleIds);
        const nextKeys = Object.keys(nextVisibleIds);

        if (
          currentKeys.length === nextKeys.length &&
          currentKeys.every(key => nextVisibleIds[key])
        ) {
          return currentVisibleIds;
        }

        return nextVisibleIds;
      });
    },
    [],
  );

  const renderItem = React.useCallback(
    ({item}: {item: ExploreItem}) => (
      <ExploreTile
        isFocused={isFocused}
        isVisible={Boolean(visibleItemIds[item.id])}
        item={item}
        onPressPost={onPressPost}
        onPressReel={onPressReel}
      />
    ),
    [isFocused, onPressPost, onPressReel, visibleItemIds],
  );

  const renderFooter = React.useCallback(() => {
    if (loadingMore) {
      return (
        <View style={styles.footerCard}>
          <ActivityIndicator color={colors.accentStrong} />
          <Text style={styles.loadingText}>Loading more Explore posts...</Text>
        </View>
      );
    }

    if (paginationError) {
      return (
        <StateCard
          actionLabel="Tap to retry"
          description={paginationError}
          onPress={onRetryLoadMore}
          title="More content is waiting"
        />
      );
    }

    return <View style={styles.footerSpacer} />;
  }, [loadingMore, onRetryLoadMore, paginationError]);

  if (loading && items.length === 0) {
    return <ExploreSkeleton />;
  }

  if (error && items.length === 0) {
    return (
      <StateCard
        actionLabel="Retry"
        description={error}
        onPress={onRetry}
        title="Explore is unavailable"
      />
    );
  }

  if (!loading && items.length === 0) {
    return (
      <StateCard
        actionLabel="Refresh"
        description="New posts and reels will appear here as people share."
        onPress={onRefresh}
        title="Explore is quiet right now"
      />
    );
  }

  return (
    <FlashList
      contentContainerStyle={styles.gridContent}
      data={items}
      drawDistance={800}
      keyExtractor={item => item.id}
      keyboardDismissMode="on-drag"
      ListFooterComponent={renderFooter}
      masonry
      numColumns={2}
      onEndReached={onLoadMore}
      onEndReachedThreshold={0.35}
      onScroll={onScroll}
      onViewableItemsChanged={handleViewableItemsChanged}
      overrideItemLayout={(layout, item) => {
        layout.span = item.span;
      }}
      refreshControl={refreshControl}
      removeClippedSubviews
      renderItem={renderItem}
      scrollEventThrottle={16}
      showsVerticalScrollIndicator={false}
      viewabilityConfig={viewabilityConfig}
    />
  );
};

const ExploreFeed = memo(ExploreFeedComponent);

export default ExploreFeed;
