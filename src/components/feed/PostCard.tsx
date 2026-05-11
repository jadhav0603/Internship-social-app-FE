import React, { memo, useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Extrapolation,
  type SharedValue,
  interpolate,
  useAnimatedStyle,
} from 'react-native-reanimated';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/RootNavigator';
import { SCREEN_HEIGHT } from '../../global/constants';
import { useFeedStore } from '../../store/feedStore';
import { Colors } from '../../theme/colors';
import { Fonts } from '../../theme/fonts';
import { Spacing } from '../../theme/spacing';
import { type Post } from '../../types';
import {
  formatCompactCount,
  formatRelativeTime,
} from '../../utils/socialFormatters';
import { GlassCard } from '../common/GlassCard';
import { PostActions } from './PostActions';
import { PostHeader } from './PostHeader';
import { PostImage } from './PostImage';

const DEFAULT_TEXT_POST_STYLE = {
  backgroundColor: 'rgba(255,255,255,0.03)',
  textColor: Colors.text.primary,
  fontStyle: 'normal' as const,
  fontWeight: Fonts.weight.regular,
};

interface PostCardProps {
  post: Post;
  index?: number;
  scrollY?: SharedValue<number>;
  onLike: (id: string) => void | Promise<void>;
  onBookmark: (id: string) => void;
  onCommentPress?: (post: Post) => void;
  onLikesPress?: (post: Post) => void;
  onPressProfile?: (post: Post) => void;
}

export const PostCard: React.FC<PostCardProps> = memo(
  ({ post, scrollY, onLike, onBookmark, onCommentPress, onLikesPress }) => {
    const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
    const [isExpanded, setIsExpanded] = useState(false);
  ({post, scrollY, onLike, onBookmark, onCommentPress, onLikesPress, onPressProfile}) => {
    const activePostUrl = useFeedStore(state => state.activePostUrl);
    const resolvedMediaType = post.media?.resourceType || post.mediaType;
    const resolvedMediaUrl =
      resolvedMediaType === 'video'
        ? post.media?.secureUrl || post.mediaUrl || ''
        : post.media?.secureUrl || post.imageUrl || post.mediaUrl || '';
    const posterUri =
      post.media?.thumbnailUrl ||
      post.thumbnailUrl ||
      post.imageUrl ||
      resolvedMediaUrl;
    const mediaUri = resolvedMediaUrl;
    const hasMedia = mediaUri.trim().length > 0;
    const caption = post.caption || '';
    const isTextOnlyPost = !hasMedia && caption.trim().length > 0;
    const shouldPlayVideo =
      resolvedMediaType === 'video' && activePostUrl === mediaUri;
    const textPostBackgroundColor =
      post.textStyle?.backgroundColor ||
      DEFAULT_TEXT_POST_STYLE.backgroundColor;
    const textPostColor =
      post.textStyle?.textColor || DEFAULT_TEXT_POST_STYLE.textColor;
    const textPostFontStyle =
      post.textStyle?.fontStyle || DEFAULT_TEXT_POST_STYLE.fontStyle;
    const textPostFontWeight =
      post.textStyle?.fontWeight || DEFAULT_TEXT_POST_STYLE.fontWeight;
    const relativeCreatedAt =
      formatRelativeTime(post.createdAt) || post.createdAt;

      post.textStyle?.backgroundColor || DEFAULT_TEXT_POST_STYLE.backgroundColor;
    const textPostColor = post.textStyle?.textColor || DEFAULT_TEXT_POST_STYLE.textColor;
    const textPostFontStyle = post.textStyle?.fontStyle || DEFAULT_TEXT_POST_STYLE.fontStyle;
    const textPostFontWeight = post.textStyle?.fontWeight || DEFAULT_TEXT_POST_STYLE.fontWeight;
    const handleLike = useCallback(() => {
      void onLike(post.id);
    }, [onLike, post.id]);

    const handleBookmark = useCallback(() => {
      onBookmark(post.id);
    }, [onBookmark, post.id]);

    const handleCommentPress = useCallback(() => {
      onCommentPress?.(post);
    }, [onCommentPress, post]);

    const handleLikesPress = useCallback(() => {
      onLikesPress?.(post);
    }, [onLikesPress, post]);
    const handlePressProfile = useCallback(() => {
      onPressProfile?.(post);
    }, [onPressProfile, post]);
    const relativeCreatedAt = formatRelativeTime(post.createdAt) || post.createdAt;

    const handleProfilePress = useCallback(() => {
      // @ts-ignore
      navigation.navigate('Profile', { userId: post.user.id });
    }, [navigation, post.user.id]);

    const animatedStyle = useAnimatedStyle(() => {
      if (!scrollY) {
        return {};
      }

      const scale = interpolate(
        scrollY.value,
        [0, SCREEN_HEIGHT * 1.5],
        [1, 0.992],
        Extrapolation.CLAMP,
      );

      return {
        transform: [{ scale }],
      };
    }, [scrollY]);

    return (
      <Animated.View style={[styles.wrapper, animatedStyle]}>
        <GlassCard style={styles.card}>
          <PostHeader 
            post={post} 
            onMenuPress={() => {}} 
            onProfilePress={handleProfilePress}
          />

          {hasMedia ? (
            <PostImage
              uri={mediaUri}
              aspectRatio={post.aspectRatio}
              mediaType={resolvedMediaType}
              posterUri={posterUri}
              shouldPlay={shouldPlayVideo}
            />
          ) : null}

          {isTextOnlyPost ? (
            <Pressable
              onPress={() => setIsExpanded(!isExpanded)}
              style={[
                styles.textPostBody,
                { backgroundColor: textPostBackgroundColor },
              ]}
            >
              <Text
                numberOfLines={isExpanded ? undefined : 2}
                style={[
                  styles.textPostContent,
                  {
                    color: textPostColor,
                    fontStyle: textPostFontStyle,
                    fontWeight: textPostFontWeight,
                  },
                ]}
              >
                {post.caption}
              </Text>
              {!isExpanded && caption.length > 40 && (
                <Text
                  style={[
                    styles.readMoreText,
                    { marginTop: 10, fontSize: Fonts.size.sm },
                  ]}
                >
                  Tap to read more
                </Text>
              )}
            </Pressable>
          ) : null}

          <PostActions
            isLiked={post.isLiked}
            isBookmarked={post.isBookmarked}
            likesCount={post.likesCount}
            commentsCount={post.commentsCount}
            onLike={handleLike}
            onComment={handleCommentPress}
            onShare={() => {}}
            onBookmark={handleBookmark}
          />

          <View style={styles.captionArea}>
            <View style={styles.metricsRow}>
              <Pressable
                disabled={!onLikesPress}
                onPress={handleLikesPress}
                style={styles.metricPressable}
              >
                <Text style={styles.likes}>
                  {formatCompactCount(post.likesCount)} likes
                </Text>
              </Pressable>

              <Pressable
                disabled={!onCommentPress}
                onPress={handleCommentPress}
                style={styles.metricPressable}
              >
                <Text style={styles.commentsMetric}>
                  {formatCompactCount(post.commentsCount)} comments
                </Text>
              </Pressable>
            </View>

            {!isTextOnlyPost && caption ? (
              <View>
                <Text
                  style={styles.caption}
                  numberOfLines={isExpanded ? undefined : 2}
                >
                  <Text style={styles.captionUser}>{post.user.username} </Text>
                  {caption}
                </Text>
                {caption.length > 60 && (
                  <Pressable
                    onPress={() => setIsExpanded(!isExpanded)}
                    style={styles.readMorePressable}
                  >
                    <Text style={styles.readMoreText}>
                      {isExpanded ? 'Show less' : '... read more'}
                    </Text>
                  </Pressable>
                )}
              </View>
              <Text style={styles.caption} numberOfLines={3}>
                <Text
                  style={styles.captionUser}
                  onPress={onPressProfile ? handlePressProfile : undefined}>
                  {post.user.username}{' '}
                </Text>
                {post.caption}
              </Text>
            ) : null}

            {post.commentsCount > 0 ? (
              <Pressable
                disabled={!onCommentPress}
                onPress={handleCommentPress}
              >
                <Text style={styles.viewComments}>View all comments</Text>
              </Pressable>
            ) : null}

            <Text style={styles.timestamp}>{relativeCreatedAt}</Text>
          </View>
        </GlassCard>
      </Animated.View>
    );
  },
  areEqual,
);

function areEqual(prevProps: PostCardProps, nextProps: PostCardProps) {
  return (
    prevProps.post.id === nextProps.post.id &&
    prevProps.post.isLiked === nextProps.post.isLiked &&
    prevProps.post.isBookmarked === nextProps.post.isBookmarked &&
    prevProps.post.likesCount === nextProps.post.likesCount &&
    prevProps.post.commentsCount === nextProps.post.commentsCount &&
    prevProps.post.caption === nextProps.post.caption &&
    prevProps.post.textStyle?.backgroundColor ===
      nextProps.post.textStyle?.backgroundColor &&
    prevProps.post.textStyle?.textColor ===
      nextProps.post.textStyle?.textColor &&
    prevProps.post.textStyle?.fontStyle ===
      nextProps.post.textStyle?.fontStyle &&
    prevProps.post.textStyle?.fontWeight ===
      nextProps.post.textStyle?.fontWeight &&
    prevProps.post.mediaUrl === nextProps.post.mediaUrl &&
    prevProps.post.imageUrl === nextProps.post.imageUrl
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginHorizontal: Spacing.sm,
    marginBottom: Spacing.itemGap,
  },
  card: {
    overflow: 'hidden',
  },
  textPostBody: {
    minHeight: 200,
    marginHorizontal: 14,
    marginBottom: 6,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(123,97,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 22,
    paddingVertical: 20,
    // @ts-ignore - cursor is supported on web
    cursor: 'pointer',
  },
  textPostContent: {
    fontSize: Fonts.size.xxl,
    fontWeight: Fonts.weight.semibold,
    lineHeight: 34,
    textAlign: 'center',
  },
  captionArea: {
    paddingHorizontal: 14,
    paddingBottom: 10,
    gap: 4,
  },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  metricPressable: {
    alignSelf: 'flex-start',
  },
  likes: {
    color: Colors.text.primary,
    fontSize: Fonts.size.sm,
    fontWeight: Fonts.weight.semibold,
  },
  commentsMetric: {
    color: Colors.text.secondary,
    fontSize: Fonts.size.sm,
    fontWeight: Fonts.weight.medium,
  },
  caption: {
    color: Colors.text.secondary,
    fontSize: Fonts.size.sm,
    lineHeight: 18,
  },
  captionUser: {
    color: Colors.text.primary,
    fontWeight: Fonts.weight.semibold,
  },
  viewComments: {
    color: Colors.text.muted,
    fontSize: Fonts.size.sm,
  },
  timestamp: {
    color: Colors.text.muted,
    fontSize: Fonts.size.xs,
    marginTop: 2,
  },
  readMorePressable: {
    marginTop: -2,
    alignSelf: 'flex-start',
    // @ts-ignore - cursor is supported on web
    cursor: 'pointer',
  },
  readMoreText: {
    color: '#3897f0', // Vibrant blue for links
    fontSize: Fonts.size.sm,
    fontWeight: Fonts.weight.semibold,
    // @ts-ignore - cursor is supported on web
    cursor: 'pointer',
  },
});
