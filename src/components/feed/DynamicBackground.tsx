import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { BlurView } from '@react-native-community/blur';
import LinearGradient from 'react-native-linear-gradient';
import { useIsFocused } from '@react-navigation/native';
import { useFeedStore } from '../../store/feedStore';

const TRANSITION_DURATION = 800;

export const DynamicBackground: React.FC = () => {
  const isFocused = useIsFocused();
  const activeUrl = useFeedStore((s) => s.activePostUrl);

  const [bg1, setBg1] = React.useState<string | null>(null);
  const [bg2, setBg2] = React.useState<string | null>(null);
  
  // 1 means bg1 is foreground, 2 means bg2 is foreground
  const activeLayer = useSharedValue<1 | 2>(1);
  const layer1Opacity = useSharedValue(1);
  const layer2Opacity = useSharedValue(0);

  useEffect(() => {
    if (!activeUrl || !isFocused) return;

    if (activeLayer.value === 1) {
      if (bg1 !== activeUrl) {
        // Switch to layer 2
        setBg2(activeUrl);
        layer2Opacity.value = withTiming(1, { duration: TRANSITION_DURATION, easing: Easing.out(Easing.ease) });
        layer1Opacity.value = withTiming(0, { duration: TRANSITION_DURATION, easing: Easing.out(Easing.ease) });
        activeLayer.value = 2;
      }
    } else {
      if (bg2 !== activeUrl) {
        // Switch to layer 1
        setBg1(activeUrl);
        layer1Opacity.value = withTiming(1, { duration: TRANSITION_DURATION, easing: Easing.out(Easing.ease) });
        layer2Opacity.value = withTiming(0, { duration: TRANSITION_DURATION, easing: Easing.out(Easing.ease) });
        activeLayer.value = 1;
      }
    }
  }, [activeUrl, activeLayer, bg1, bg2, layer1Opacity, layer2Opacity, isFocused]);

  const style1 = useAnimatedStyle(() => ({ opacity: layer1Opacity.value }));
  const style2 = useAnimatedStyle(() => ({ opacity: layer2Opacity.value }));

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {/* Background Layer 1 */}
      {bg1 && (
        <Animated.Image
          source={{ uri: bg1 }}
          style={[StyleSheet.absoluteFill, style1]}
          resizeMode="cover"
          blurRadius={10} // Base blur for performance
        />
      )}
      
      {/* Background Layer 2 */}
      {bg2 && (
        <Animated.Image
          source={{ uri: bg2 }}
          style={[StyleSheet.absoluteFill, style2]}
          resizeMode="cover"
          blurRadius={10}
        />
      )}

      {/* Cinematic Blur Overlay */}
      <BlurView
        style={StyleSheet.absoluteFill}
        blurType="dark"
        blurAmount={40}
        reducedTransparencyFallbackColor="#0D0D0F"
      />

      {/* Vignette Gradient Overlay */}
      <LinearGradient
        colors={[
          'rgba(13,13,15,0.4)',  // Top (Header)
          'rgba(13,13,15,0.6)',  // Middle
          'rgba(13,13,15,0.9)',  // Bottom (Nav)
        ]}
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
};
