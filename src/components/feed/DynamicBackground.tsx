import React, {useEffect, useRef, useState} from 'react';
import {StyleSheet, View} from 'react-native';
import {useIsFocused} from '@react-navigation/native';
import LinearGradient from 'react-native-linear-gradient';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import {useFeedStore} from '../../store/feedStore';

const TRANSITION_DURATION = 1100;
const SWITCH_SETTLE_DELAY = 260;

export const DynamicBackground: React.FC = () => {
  const isFocused = useIsFocused();
  const activeUrl = useFeedStore(store => store.activePostUrl);
  const [bg1, setBg1] = useState<string | null>(null);
  const [bg2, setBg2] = useState<string | null>(null);
  const activeLayer = useSharedValue<1 | 2>(1);
  const layer1Opacity = useSharedValue(1);
  const layer2Opacity = useSharedValue(0);
  const pendingUrlRef = useRef<string | null>(null);
  const transitionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (transitionTimerRef.current) {
        clearTimeout(transitionTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!activeUrl || !isFocused) {
      return;
    }

    pendingUrlRef.current = activeUrl;

    if (transitionTimerRef.current) {
      clearTimeout(transitionTimerRef.current);
    }

    transitionTimerRef.current = setTimeout(() => {
      const nextUrl = pendingUrlRef.current;

      if (!nextUrl) {
        return;
      }

      if (activeLayer.value === 1) {
        if (bg2 !== nextUrl) {
          setBg2(nextUrl);
          layer2Opacity.value = withTiming(1, {
            duration: TRANSITION_DURATION,
            easing: Easing.inOut(Easing.quad),
          });
          layer1Opacity.value = withTiming(0, {
            duration: TRANSITION_DURATION,
            easing: Easing.inOut(Easing.quad),
          });
          activeLayer.value = 2;
        }

        return;
      }

      if (bg1 !== nextUrl) {
        setBg1(nextUrl);
        layer1Opacity.value = withTiming(1, {
          duration: TRANSITION_DURATION,
          easing: Easing.inOut(Easing.quad),
        });
        layer2Opacity.value = withTiming(0, {
          duration: TRANSITION_DURATION,
          easing: Easing.inOut(Easing.quad),
        });
        activeLayer.value = 1;
      }
    }, SWITCH_SETTLE_DELAY);

    return () => {
      if (transitionTimerRef.current) {
        clearTimeout(transitionTimerRef.current);
      }
    };
  }, [activeLayer, activeUrl, bg1, bg2, isFocused, layer1Opacity, layer2Opacity]);

  const style1 = useAnimatedStyle(() => ({opacity: layer1Opacity.value}));
  const style2 = useAnimatedStyle(() => ({opacity: layer2Opacity.value}));

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {bg1 ? (
        <Animated.Image
          source={{uri: bg1}}
          style={[StyleSheet.absoluteFill, style1]}
          resizeMode="cover"
          blurRadius={10}
        />
      ) : null}

      {bg2 ? (
        <Animated.Image
          source={{uri: bg2}}
          style={[StyleSheet.absoluteFill, style2]}
          resizeMode="cover"
          blurRadius={10}
        />
      ) : null}

      <View style={styles.scrim} />

      <LinearGradient
        colors={[
          'rgba(11,11,16,0.15)',
          'rgba(11,11,16,0.30)',
          'rgba(11,11,16,0.50)',
          'rgba(11,11,16,0.80)',
        ]}
        locations={[0, 0.35, 0.7, 1]}
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  scrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(8,8,12,0.18)',
  },
});
