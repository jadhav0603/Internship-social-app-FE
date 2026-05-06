// ─────────────────────────────────────────────
//  SkeletonLoader — Animated shimmer placeholders
//  Animations via React Native built-in Animated
// ─────────────────────────────────────────────
import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Dimensions, Animated } from 'react-native';

const { width: SCREEN_W } = Dimensions.get('window');
const CARD_W = SCREEN_W - 32;

// ── Shimmer atom ───────────────────────────────
const Shimmer: React.FC<{ width: number | string; height: number; radius?: number }> = ({
  width, height, radius = 8,
}) => {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.timing(anim, { toValue: 1, duration: 1100, useNativeDriver: true }),
    ).start();
  }, [anim]);

  const translateX = anim.interpolate({
    inputRange:  [0, 1],
    outputRange: [-CARD_W, CARD_W],
  });

  return (
    <View style={[styles.shimmerBox, { width: width as any, height, borderRadius: radius }]}>
      <Animated.View
        style={[
          styles.shimmerShine,
          { transform: [{ translateX }] },
        ]}
      />
    </View>
  );
};

// ── Story skeleton row ─────────────────────────
const StorySkeletonRow = () => (
  <View style={styles.storyRow}>
    {[...Array(5)].map((_, i) => (
      <View key={i} style={styles.storyItem}>
        <Shimmer width={64} height={64} radius={32} />
        <Shimmer width={50} height={8} radius={4} />
      </View>
    ))}
  </View>
);

// ── Post card skeleton ─────────────────────────
const PostCardSkeleton = () => (
  <View style={styles.card}>
    <View style={styles.cardHeader}>
      <Shimmer width={42} height={42} radius={21} />
      <View style={styles.cardHeaderText}>
        <Shimmer width={120} height={10} radius={5} />
        <Shimmer width={80}  height={8}  radius={4} />
      </View>
    </View>
    <Shimmer width="100%" height={CARD_W} radius={12} />
    <View style={styles.cardActions}>
      <View style={styles.cardActionGroup}>
        <Shimmer width={24} height={24} radius={12} />
        <Shimmer width={24} height={24} radius={12} />
        <Shimmer width={24} height={24} radius={12} />
      </View>
      <Shimmer width={24} height={24} radius={12} />
    </View>
    <Shimmer width="90%" height={8} radius={4} />
    <Shimmer width="70%" height={8} radius={4} />
  </View>
);

// ── Exported full skeleton ─────────────────────
export const FeedSkeleton: React.FC = () => (
  <View style={styles.wrapper}>
    <StorySkeletonRow />
    <PostCardSkeleton />
    <PostCardSkeleton />
  </View>
);

const styles = StyleSheet.create({
  wrapper: { paddingHorizontal: 16 },

  shimmerBox: {
    backgroundColor: 'rgba(255,255,255,0.07)',
    overflow: 'hidden',
  },

  shimmerShine: {
    position: 'absolute', top: 0, bottom: 0, width: CARD_W,
    backgroundColor: 'rgba(255,255,255,0.09)',
  },

  storyRow:  { flexDirection: 'row', gap: 12, paddingVertical: 16 },
  storyItem: { alignItems: 'center', gap: 8 },

  card: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 20, borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    padding: 16, marginBottom: 14, gap: 12,
  },
  cardHeader:  { flexDirection: 'row', alignItems: 'center' },
  cardHeaderText: {
    marginLeft: 10,
    gap: 6,
  },
  cardActions: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', paddingTop: 4,
  },
  cardActionGroup: {
    flexDirection: 'row',
    gap: 16,
  },
});
