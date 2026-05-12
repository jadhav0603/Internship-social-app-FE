// ─────────────────────────────────────────────
//  PostActions — Like, Comment, Share, Bookmark
//  Animations via React Native built-in Animated
// ─────────────────────────────────────────────
import React, { useCallback, useRef } from 'react';
import { View, TouchableOpacity, StyleSheet, Animated } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Colors } from '../../theme/colors';

// ── SVG Icons ──────────────────────────────────
const HeartIcon: React.FC<{ filled: boolean }> = ({ filled }) => (
  <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
    <Path
      d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"
      fill={filled ? Colors.like : 'none'}
      stroke={filled ? Colors.like : Colors.text.secondary}
      strokeWidth={filled ? 0 : 1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const CommentIcon = () => (
  <Svg width={23} height={23} viewBox="0 0 24 24" fill="none">
    <Path
      d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"
      stroke={Colors.text.secondary}
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const ShareIcon = () => (
  <Svg width={23} height={23} viewBox="0 0 24 24" fill="none">
    <Path
      d="M22 2L11 13"
      stroke={Colors.text.secondary}
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M22 2L15 22l-4-9-9-4 20-7z"
      stroke={Colors.text.secondary}
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const BookmarkIcon: React.FC<{ filled: boolean }> = ({ filled }) => (
  <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
    <Path
      d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"
      fill={filled ? Colors.accent.purple : 'none'}
      stroke={filled ? Colors.accent.purple : Colors.text.secondary}
      strokeWidth={filled ? 0 : 1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

// ── Animated Like button ───────────────────────
const LikeButton: React.FC<{ isLiked: boolean; onPress: () => void }> = ({
  isLiked,
  onPress,
}) => {
  const scale = useRef(new Animated.Value(1)).current;

  const handlePress = useCallback(() => {
    Animated.sequence([
      Animated.spring(scale, { toValue: 1.35, useNativeDriver: true } as any),
      Animated.spring(scale, { toValue: 1, useNativeDriver: true } as any),
    ]).start();
    onPress();
  }, [scale, onPress]);

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <TouchableOpacity onPress={handlePress} hitSlop={10} activeOpacity={0.8}>
        <HeartIcon filled={isLiked} />
      </TouchableOpacity>
    </Animated.View>
  );
};

// ── Main PostActions ────────────────────────────
interface PostActionsProps {
  isLiked: boolean;
  isBookmarked: boolean;
  likesCount: number;
  commentsCount: number;
  onLike: () => void;
  onComment: () => void;
  onShare: () => void;
  onBookmark: () => void;
}

export const PostActions: React.FC<PostActionsProps> = React.memo(
  ({ isLiked, isBookmarked, onLike, onComment, onShare, onBookmark }) => (
    <View style={styles.container}>
      <View style={styles.leftRow}>
        <LikeButton isLiked={isLiked} onPress={onLike} />
        <TouchableOpacity onPress={onComment} hitSlop={10} activeOpacity={0.7}>
          <CommentIcon />
        </TouchableOpacity>
        <TouchableOpacity onPress={onShare} hitSlop={10} activeOpacity={0.7}>
          <ShareIcon />
        </TouchableOpacity>
      </View>
      <TouchableOpacity onPress={onBookmark} hitSlop={10} activeOpacity={0.7}>
        <BookmarkIcon filled={isBookmarked} />
      </TouchableOpacity>
    </View>
  ),
);

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  leftRow: { flexDirection: 'row', alignItems: 'center', gap: 20 },
});
