import React, {memo, useCallback, useEffect, useMemo, useState} from 'react';
import {
  ActivityIndicator,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  RefreshControl,
  Text,
  View,
} from 'react-native';
import {FlashList, type ListRenderItemInfo} from '@shopify/flash-list';
import LinearGradient from 'react-native-linear-gradient';
import Video from 'react-native-video';
import Svg, {Ellipse, Circle} from 'react-native-svg';

import {colors} from '../../../theme';
import {Post} from '../../../types';
import {formatCompactCount} from '../../../utils/socialFormatters';
import {ExploreItem} from '../explore.types';
import {SearchFadeImage} from './SearchFadeImage';
import ExploreSkeleton from './ExploreSkeleton';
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

const getPostVideoUri = (post?: Post) => {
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

const getPostPosterUri = (post?: Post) =>
  post?.media?.thumbnailUrl ||
  post?.thumbnailUrl ||
  post?.imageUrl ||
  post?.mediaUrl ||
  '';

const isVideoTile = (item: ExploreItem) =>
  item.type === 'reel' || Boolean(getPostVideoUri(item.post));

const getVideoUri = (item: ExploreItem) =>
  item.type === 'reel'
    ? item.reel?.mediaUrl || ''
    : getPostVideoUri(item.post);

const getPosterUri = (item: ExploreItem) =>
  item.type === 'reel'
    ? item.reel?.thumbnailUrl || item.reel?.mediaUrl || item.imageUri || ''
    : getPostPosterUri(item.post) || item.imageUri || '';

const getMetaLabel = (item: ExploreItem) =>
  item.type === 'reel'
    ? item.reel?.author?.displayName || 'Reel'
    : item.subtitle || item.post?.user?.displayName || item.post?.user?.username || 'Post';

const getStatCount = (item: ExploreItem) =>
  item.type === 'reel'
    ? item.reel?.likesCount ?? 0
    : item.post?.likesCount ?? item.post?.commentsCount ?? 0;

const ExploreViewsIcon = () => (
  <Svg fill="none" height={13} viewBox="0 0 18 18" width={13}>
    <Ellipse
      cx="9"
      cy="9"
      rx="6.8"
      ry="4.3"
      stroke="#FFFFFF"
      strokeWidth={1.7}
    />
    <Circle cx="9" cy="9" fill="#FFFFFF" r="1.9" />
  </Svg>
);

const EmptyExploreState = memo(({onRetry}: {onRetry: () => void}) => (
  <View style={styles.stateCard}>
    <Text style={styles.emptyStateLabel}>Explore</Text>
    <Text style={styles.stateTitle}>No content to explore yet</Text>
    <Text style={styles.stateText}>
      Pull to refresh and we&apos;ll try loading the latest posts and reels again.
    </Text>
    <Pressable onPress={onRetry} style={styles.stateButton}>
      <Text style={styles.stateButtonText}>Reload Explore</Text>
    </Pressable>
  </View>
));

const ErrorExploreState = memo(
  ({error, onRetry}: {error: string; onRetry: () => void}) => (
    <View style={styles.stateCard}>
      <Text style={styles.stateTitle}>Explore unavailable</Text>
      <Text style={styles.stateText}>{error}</Text>
      <Pressable onPress={onRetry} style={styles.stateButton}>
        <Text style={styles.stateButtonText}>Try Again</Text>
      </Pressable>
    </View>
  ),
);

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

    const shouldShowPoster = !isReady || hasError || !isVisible;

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
    isVisible,
    item,
    onPressPost,
    onPressReel,
  }: {
    isVisible: boolean;
    item: ExploreItem;
    onPressPost: (item: ExploreItem) => void;
    onPressReel: (item: ExploreItem) => void;
  }) => {
    const hasVideo = isVideoTile(item);
    const posterUri = getPosterUri(item);
    const videoUri = getVideoUri(item);
    const statCount = formatCompactCount(getStatCount(item));
    const pressHandler =
      item.type === 'reel'
        ? () => onPressReel(item)
        : () => onPressPost(item);

    return (
      <View style={styles.tileContainer}>
        <Pressable onPress={pressHandler} style={styles.tilePressable}>
          {hasVideo && videoUri ? (
            <ExploreVideoPreview
              isVisible={isVisible}
              posterUri={posterUri}
              uri={videoUri}
            />
          ) : posterUri ? (
            <SearchFadeImage
              style={styles.mediaFrame}
              tintColor="rgba(27, 35, 52, 0.24)"
              uri={posterUri}
            />
          ) : (
            <View
              style={[
                styles.mediaFrame,
                styles.tileFallback,
                item.type === 'reel'
                  ? styles.tileFallbackReel
                  : styles.tileFallbackPost,
              ]}>
              <Text numberOfLines={3} style={styles.tileTitle}>
                {item.title}
              </Text>
            </View>
          )}

          <LinearGradient
            colors={[
              'rgba(4, 8, 18, 0)',
              'rgba(4, 8, 18, 0.08)',
              'rgba(4, 8, 18, 0.66)',
            ]}
            style={styles.tileOverlay}>
            <View style={styles.tileTopRow}>
              <View
                style={[
                  styles.typePill,
                  item.type === 'reel'
                    ? styles.typePillReel
                    : styles.typePillPost,
                ]}>
                <Text style={styles.typePillText}>
                  {item.type === 'reel' ? 'Reel' : hasVideo ? 'Video' : 'Post'}
                </Text>
              </View>
              {hasVideo ? (
                <View style={styles.playBadge}>
                  <View style={styles.playDot} />
                </View>
              ) : null}
            </View>

            <View style={styles.tileFooterRow}>
              <View style={styles.statPill}>
                <ExploreViewsIcon />
                <Text style={styles.statText}>{statCount}</Text>
              </View>
              {!posterUri && !hasVideo ? (
                <Text numberOfLines={1} style={styles.tileFallbackLabel}>
                  {getMetaLabel(item)}
                </Text>
              ) : null}
            </View>
          </LinearGradient>
        </Pressable>
      </View>
    );
  },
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
  const [visibleItemIds, setVisibleItemIds] = useState<Record<string, true>>({});

  const keyExtractor = useCallback((item: ExploreItem) => item.id, []);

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

      setVisibleItemIds(currentIds => {
        const currentKeys = Object.keys(currentIds);
        const nextKeys = Object.keys(nextVisibleIds);

        if (
          currentKeys.length === nextKeys.length &&
          currentKeys.every(key => nextVisibleIds[key])
        ) {
          return currentIds;
        }

        return nextVisibleIds;
      });
    },
    [],
  );

  const renderFooter = useCallback(() => {
    if (loadingMore) {
      return (
        <View>
          <View style={styles.footerCard}>
            <ActivityIndicator color={colors.accentStrong} />
            <Text style={styles.footerText}>Loading more Explore posts...</Text>
          </View>
          <ExploreSkeleton compact />
        </View>
      );
    }

    if (paginationError) {
      return (
        <Pressable onPress={onRetryLoadMore} style={styles.footerCard}>
          <Text style={styles.footerText}>{paginationError}</Text>
          <Text style={styles.footerAction}>Tap to retry</Text>
        </Pressable>
      );
    }

    return <View style={styles.footerSpacer} />;
  }, [loadingMore, onRetryLoadMore, paginationError]);

  const renderItem = useCallback(
    ({item}: ListRenderItemInfo<ExploreItem>) => (
      <ExploreTile
        isVisible={Boolean(visibleItemIds[item.id])}
        item={item}
        onPressPost={onPressPost}
        onPressReel={onPressReel}
      />
    ),
    [onPressPost, onPressReel, visibleItemIds],
  );

  if (loading && items.length === 0) {
    return <ExploreSkeleton />;
  }

  if (error && items.length === 0) {
    return <ErrorExploreState error={error} onRetry={onRetry} />;
  }

  return (
    <FlashList
      contentContainerStyle={styles.listContent}
      data={items}
      decelerationRate="fast"
      drawDistance={400}
      keyExtractor={keyExtractor}
      keyboardDismissMode="on-drag"
      ListEmptyComponent={<EmptyExploreState onRetry={onRetry} />}
      ListFooterComponent={renderFooter}
      numColumns={3}
      onEndReached={onLoadMore}
      onEndReachedThreshold={0.35}
      onScroll={onScroll}
      onViewableItemsChanged={handleViewableItemsChanged}
      refreshControl={
        <RefreshControl
          colors={[colors.accentStrong]}
          onRefresh={onRefresh}
          progressBackgroundColor={colors.background}
          refreshing={refreshing}
          tintColor={colors.accentStrong}
        />
      }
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
