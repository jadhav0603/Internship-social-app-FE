// ─────────────────────────────────────────────
//  PostCard — Full glassmorphism post card
//  Animations via React Native built-in Animated
// ─────────────────────────────────────────────
import React, { useState, useCallback, memo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, { 
  useAnimatedStyle, 
  interpolate, 
  Extrapolation,
  SharedValue,
} from 'react-native-reanimated';
import { Post }        from '../../types';
import { GlassCard }   from '../common/GlassCard';
import { PostHeader }  from './PostHeader';
import { PostImage }   from './PostImage';
import { PostActions } from './PostActions';
import { Colors }      from '../../theme/colors';
import { Fonts }       from '../../theme/fonts';
import { Spacing }     from '../../theme/spacing';
import { formatLikesCount } from '../../data/mockData';
import { SCREEN_HEIGHT } from '../../global/constants';
import { useFeedStore } from '../../store/feedStore';

interface PostCardProps {
  post:       Post;
  index:      number;
  scrollY?:   SharedValue<number>;
  onLike:     (id: string) => void;
  onBookmark: (id: string) => void;
}

export const PostCard: React.FC<PostCardProps> = memo(({ post, scrollY, onLike, onBookmark }) => {
  const [layout, setLayout] = useState({ y: 0, height: 500 });
  const activePostUrl = useFeedStore((state) => state.activePostUrl);
  const mediaUri =
    post.mediaType === 'video' && post.mediaUrl ? post.mediaUrl : post.imageUrl || '';
  const hasMedia = mediaUri.trim().length > 0;
  const isTextOnlyPost = !hasMedia && post.caption.trim().length > 0;
  const shouldPlayVideo =
    post.mediaType === 'video' && Boolean(post.imageUrl) && activePostUrl === post.imageUrl;

  const handleLike     = useCallback(() => onLike(post.id),     [onLike,     post.id]);
  const handleBookmark = useCallback(() => onBookmark(post.id), [onBookmark, post.id]);

  const animStyle = useAnimatedStyle(() => {
    if (!scrollY || layout.y === 0) return {};
    
    // Calculate the center of the screen
    const screenCenter = scrollY.value + SCREEN_HEIGHT / 2;
    // Calculate the center of this card
    const cardCenter = layout.y + layout.height / 2;
    
    // Distance from center of screen to center of card
    const distance = Math.abs(screenCenter - cardCenter);
    const maxDist = SCREEN_HEIGHT / 1.5;

    const scale = interpolate(
      distance,
      [0, maxDist],
      [1, 0.92],
      Extrapolation.CLAMP
    );

    const opacity = interpolate(
      distance,
      [0, maxDist],
      [1, 0.7],
      Extrapolation.CLAMP
    );

    return {
      transform: [{ scale }],
      opacity,
    };
  });

  return (
    <Animated.View 
      style={[styles.wrapper, animStyle]}
      onLayout={(e) => {
        setLayout({ y: e.nativeEvent.layout.y, height: e.nativeEvent.layout.height });
      }}
    >
      <GlassCard style={styles.card}>
        <PostHeader
          post={post}
          onMenuPress={() => {}}
        />
        {hasMedia ? (
          <PostImage
            uri={mediaUri}
            aspectRatio={post.aspectRatio}
            mediaType={post.mediaType}
            posterUri={post.thumbnailUrl || post.imageUrl}
            shouldPlay={shouldPlayVideo}
          />
        ) : null}
        {isTextOnlyPost ? (
          <View style={styles.textPostBody}>
            <Text style={styles.textPostContent}>{post.caption}</Text>
          </View>
        ) : null}
        <PostActions
          isLiked={post.isLiked}
          isBookmarked={post.isBookmarked}
          likesCount={post.likesCount}
          commentsCount={post.commentsCount}
          onLike={handleLike}
          onComment={() => {}}
          onShare={() => {}}
          onBookmark={handleBookmark}
        />
        <View style={styles.captionArea}>
          <Text style={styles.likes}>{formatLikesCount(post.likesCount)} likes</Text>
          {!isTextOnlyPost ? (
            <Text style={styles.caption} numberOfLines={3}>
              <Text style={styles.captionUser}>{post.user.username} </Text>
              {post.caption}
            </Text>
          ) : null}
          {post.commentsCount > 0 && (
            <Text style={styles.viewComments}>
              View all {post.commentsCount} comments
            </Text>
          )}
          <Text style={styles.timestamp}>{post.createdAt}</Text>
        </View>
      </GlassCard>
    </Animated.View>
  );
}, (prevProps, nextProps) => {
  // Only re-render if post data changed or important props changed
  return (
    prevProps.post.id === nextProps.post.id &&
    prevProps.post.isLiked === nextProps.post.isLiked &&
    prevProps.post.isBookmarked === nextProps.post.isBookmarked &&
    prevProps.post.likesCount === nextProps.post.likesCount &&
    prevProps.post.commentsCount === nextProps.post.commentsCount &&
    prevProps.index === nextProps.index
  );
});

const styles = StyleSheet.create({
  wrapper: { marginHorizontal: Spacing.base, marginBottom: Spacing.itemGap },
  card:    { overflow: 'hidden' },
  textPostBody: {
    minHeight: 220,
    marginHorizontal: 14,
    marginBottom: 6,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(123,97,255,0.18)',
    backgroundColor: 'rgba(255,255,255,0.03)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 22,
    paddingVertical: 28,
  },
  textPostContent: {
    color: Colors.text.primary,
    fontSize: Fonts.size.xxl,
    fontWeight: Fonts.weight.semibold,
    lineHeight: 34,
    textAlign: 'center',
  },
  captionArea: { paddingHorizontal: 14, paddingBottom: 14, gap: 5 },
  likes:       { color: Colors.text.primary,   fontSize: Fonts.size.sm, fontWeight: Fonts.weight.semibold },
  caption:     { color: Colors.text.secondary, fontSize: Fonts.size.sm, lineHeight: 18 },
  captionUser: { color: Colors.text.primary,   fontWeight: Fonts.weight.semibold },
  viewComments:{ color: Colors.text.muted,     fontSize: Fonts.size.sm },
  timestamp:   { color: Colors.text.muted,     fontSize: Fonts.size.xs, marginTop: 2 },
});
