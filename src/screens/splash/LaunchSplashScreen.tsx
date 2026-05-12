import React, {useEffect, useRef} from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  ImageBackground,
  StyleSheet,
  View,
} from 'react-native';
import {DotLottie} from '@lottiefiles/dotlottie-react-native';

const splashBackground = require('../../assets/images/splash screen/spash background.png');
const splashLogoAnimation = require('../../assets/images/splash screen/applogo.lottie');

const floatingAccents = [
  {
    source: require('../../assets/images/splash screen/Social Bubble.lottie'),
    size: 94,
    top: 106,
    left: 16,
    drift: 12,
    duration: 3000,
    delay: 0,
  },
  {
    source: require('../../assets/images/splash screen/Orange Network.lottie'),
    size: 118,
    top: 172,
    right: 12,
    drift: 16,
    duration: 3600,
    delay: 220,
  },
  {
    source: require('../../assets/images/splash screen/Remote job.lottie'),
    size: 132,
    top: 286,
    left: 10,
    drift: 15,
    duration: 3900,
    delay: 150,
  },
  {
    source: require('../../assets/images/splash screen/Loader Design for messages.lottie'),
    size: 76,
    top: 362,
    right: 42,
    drift: 10,
    duration: 2800,
    delay: 90,
  },
  {
    source: require('../../assets/images/splash screen/Mobile chat dialog application interface.lottie'),
    size: 156,
    bottom: 126,
    right: 4,
    drift: 18,
    duration: 4300,
    delay: 320,
  },
] as const;

type FloatingAccentProps = (typeof floatingAccents)[number];

const FloatingAccent: React.FC<FloatingAccentProps> = ({
  source,
  size,
  drift,
  duration,
  delay,
  ...positionStyle
}) => {
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(progress, {
          toValue: 1,
          duration,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(progress, {
          toValue: 0,
          duration,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );

    let timeoutId: ReturnType<typeof setTimeout> | null = null;

    if (delay > 0) {
      timeoutId = setTimeout(() => {
        animation.start();
      }, delay);
    } else {
      animation.start();
    }

    return () => {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
      animation.stop();
    };
  }, [delay, duration, progress]);

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.accent,
        positionStyle,
        {
          transform: [
            {
              translateY: progress.interpolate({
                inputRange: [0, 1],
                outputRange: [0, -drift],
              }),
            },
          ],
        },
      ]}>
      <DotLottie
        source={source}
        autoplay
        loop
        style={{width: size, height: size}}
      />
    </Animated.View>
  );
};

export const LaunchSplashScreen: React.FC = () => {
  const {width, height} = Dimensions.get('window');

  return (
    <View style={styles.container}>
      <ImageBackground
        source={splashBackground}
        resizeMode="cover"
        style={styles.background}>
        <View style={styles.overlay} />

        {floatingAccents.map(accent => (
          <FloatingAccent
            key={`${accent.size}-${accent.duration}`}
            {...accent}
          />
        ))}

        <View style={styles.logoWrapper}>
          <DotLottie
            source={splashLogoAnimation}
            autoplay
            loop
            style={[
              styles.logo,
              {
                width: Math.min(width * 0.68, 310),
                height: Math.min(height * 0.24, 220),
              },
            ]}
          />
        </View>
      </ImageBackground>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#120B2D',
  },
  background: {
    flex: 1,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(9, 6, 23, 0.18)',
  },
  accent: {
    position: 'absolute',
    opacity: 0.96,
    zIndex: 2,
    elevation: 2,
  },
  logoWrapper: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  logo: {
    maxWidth: '100%',
  },
});
