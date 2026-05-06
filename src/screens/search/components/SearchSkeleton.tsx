import React, {memo, useEffect, useMemo, useRef} from 'react';
import {
  Animated,
  DimensionValue,
  Easing,
  View,
} from 'react-native';

import styles from './searchSkeleton.styles';

type SearchLoadingStateProps = {
  compact?: boolean;
};

const ShimmerBlock = ({
  height,
  width = '100%',
}: {
  height: number;
  width?: DimensionValue;
}) => {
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
    <View style={[styles.block, { height, width }]}>
      <Animated.View
        style={[styles.shimmer, { transform: [{ translateX }] }]}
      />
    </View>
  );
};

const SearchLoadingStateComponent = ({compact}: SearchLoadingStateProps) => {
  const gridItems = useMemo(() => [0, 1, 2, 3, 4, 5], []);

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <View style={styles.row}>
          <ShimmerBlock height={54} width={54} />
          <View style={styles.column}>
            <ShimmerBlock height={14} width="58%" />
            <ShimmerBlock height={12} width="42%" />
          </View>
        </View>
        <ShimmerBlock height={12} width="100%" />
        <ShimmerBlock height={12} width="72%" />
      </View>

      <View style={styles.card}>
        <ShimmerBlock height={16} width="34%" />
        <View style={styles.grid}>
          {gridItems.map(item => (
            <ShimmerBlock key={item} height={compact ? 96 : 118} width="31%" />
          ))}
        </View>
      </View>

      <View style={styles.card}>
        <ShimmerBlock height={16} width="28%" />
        <ShimmerBlock height={68} width="100%" />
        <ShimmerBlock height={68} width="100%" />
      </View>
    </View>
  );
};

const SearchLoadingState = memo(SearchLoadingStateComponent);

export default SearchLoadingState;
