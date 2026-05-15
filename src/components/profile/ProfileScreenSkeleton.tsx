import React, {memo, useEffect, useRef} from 'react';
import {
  Animated,
  Easing,
  View,
} from 'react-native';
import {useTheme} from '../../context/ThemeContext';
import {profileScreenSkeletonStyles as styles} from './ProfileScreenSkeleton.style';

const SkeletonBlock: React.FC<{
  style: any;
  shimmerStyle?: any;
  trackStyle?: any;
}> = ({style, shimmerStyle, trackStyle}) => {
  const translateX = useRef(new Animated.Value(-140)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.timing(translateX, {
        toValue: 280,
        duration: 1100,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );

    animation.start();

    return () => {
      animation.stop();
    };
  }, [translateX]);

  return (
    <View style={[styles.shimmerBase, style, shimmerStyle]}>
      <View style={styles.shimmerFill}>
        <Animated.View
          style={[
            styles.shimmerTrack,
            trackStyle,
            {transform: [{translateX}]},
          ]}
        />
      </View>
    </View>
  );
};

export const ProfileScreenSkeleton: React.FC = memo(() => {
  const {isDarkMode} = useTheme();
  const shimmerStyle = !isDarkMode ? styles.lightShimmerBase : null;
  const trackStyle = !isDarkMode ? styles.lightShimmerTrack : null;

  return (
    <View style={styles.section}>
      <View style={styles.avatarShell}>
        <SkeletonBlock
          style={styles.avatar}
          shimmerStyle={shimmerStyle}
          trackStyle={trackStyle}
        />
      </View>

      <View style={styles.heroCardShell}>
        <SkeletonBlock
          style={[styles.cover, !isDarkMode ? styles.lightCover : null]}
          shimmerStyle={shimmerStyle}
          trackStyle={trackStyle}
        />

        <View style={[styles.heroCard, !isDarkMode ? styles.lightCard : null]}>
          <View style={styles.header}>
            <SkeletonBlock
              style={styles.nameBlock}
              shimmerStyle={shimmerStyle}
              trackStyle={trackStyle}
            />
            <SkeletonBlock
              style={styles.metaBlock}
              shimmerStyle={shimmerStyle}
              trackStyle={trackStyle}
            />
          </View>

          <SkeletonBlock
            style={styles.bioBlock}
            shimmerStyle={shimmerStyle}
            trackStyle={trackStyle}
          />
          <SkeletonBlock
            style={[styles.bioBlock, styles.bioBlockShort]}
            shimmerStyle={shimmerStyle}
            trackStyle={trackStyle}
          />

          <View style={styles.statsStrip}>
            {[0, 1, 2].map(index => (
              <View key={index} style={styles.statItem}>
                <SkeletonBlock
                  style={styles.statValue}
                  shimmerStyle={shimmerStyle}
                  trackStyle={trackStyle}
                />
                <SkeletonBlock
                  style={styles.statLabel}
                  shimmerStyle={shimmerStyle}
                  trackStyle={trackStyle}
                />
              </View>
            ))}
          </View>

          <View style={styles.actionRow}>
            <SkeletonBlock
              style={styles.actionButton}
              shimmerStyle={shimmerStyle}
              trackStyle={trackStyle}
            />
            <SkeletonBlock
              style={styles.actionButton}
              shimmerStyle={shimmerStyle}
              trackStyle={trackStyle}
            />
          </View>
        </View>
      </View>

      <View style={styles.tabsWrap}>
        <View style={styles.tabsRow}>
          {[0, 1, 2].map(index => (
            <SkeletonBlock
              key={index}
              style={styles.tabPill}
              shimmerStyle={shimmerStyle}
              trackStyle={trackStyle}
            />
          ))}
        </View>

        <View style={styles.grid}>
          {Array.from({length: 6}).map((_, index) => (
            <SkeletonBlock
              key={index}
              style={styles.tile}
              shimmerStyle={shimmerStyle}
              trackStyle={trackStyle}
            />
          ))}
        </View>
      </View>
    </View>
  );
});
