import React, {memo, useEffect, useRef} from 'react';
import {
  Animated,
  Easing,
  View,
} from 'react-native';

import SearchLoadingState from './SearchSkeleton';
import styles from './exploreFeed.styles';

const SkeletonTile = ({style}: {style?: object}) => {
  const shimmer = useRef(new Animated.Value(0)).current;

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
    outputRange: [-140, 220],
  });

  return (
    <View style={[styles.skeletonTile, style]}>
      <Animated.View
        style={[styles.skeletonShimmer, {transform: [{translateX}]}]}
      />
    </View>
  );
};

const ExploreSkeletonComponent = ({compact = false}: {compact?: boolean}) => (
  <View style={styles.skeletonWrap}>
    {compact ? null : <SearchLoadingState compact />}
    <View style={styles.skeletonGridRow}>
      <SkeletonTile style={styles.skeletonTileTall} />
      <View style={styles.skeletonTileColumn}>
        <SkeletonTile style={styles.skeletonTileCompact} />
        <SkeletonTile
          style={compact ? styles.skeletonTileCompact : styles.skeletonTileHero}
        />
      </View>
    </View>
  </View>
);

const ExploreSkeleton = memo(ExploreSkeletonComponent);

export default ExploreSkeleton;
