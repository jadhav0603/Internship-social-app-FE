import React, { useRef, useState } from 'react';
import { View, StyleSheet, Animated } from 'react-native';
import Svg, { Path, Defs, LinearGradient, Stop } from 'react-native-svg';
import { TapGestureHandler, State, GestureHandlerRootView } from 'react-native-gesture-handler';

// Premium Multi-Linear Gradients
const GRADIENTS = [
  // Instagram classic vibe
  [{ color: '#feda75', offset: '0%' }, { color: '#fa7e1e', offset: '30%' }, { color: '#d62976', offset: '60%' }, { color: '#962fbf', offset: '100%' }],
  // Deep pink to purple
  [{ color: '#ff0844', offset: '0%' }, { color: '#ffb199', offset: '100%' }],
  // Vibrant violet
  [{ color: '#b224ef', offset: '0%' }, { color: '#7579ff', offset: '100%' }],
  // Rich sunset
  [{ color: '#f83600', offset: '0%' }, { color: '#f9d423', offset: '100%' }],
  // Pink passion
  [{ color: '#ff758c', offset: '0%' }, { color: '#ff7eb3', offset: '100%' }],
];

interface FloatingHeart {
  id: number;
  x: number;
  y: number;
  gradient: typeof GRADIENTS[0];
  anim: Animated.Value;
}

export interface DoubleTapToLikeProps {
  isLiked?: boolean;
  onLike?: () => void;
  onSingleTap?: () => void;
  onDoubleTap?: () => void;
  fillContainer?: boolean;
  children: React.ReactNode;
}

export const DoubleTapToLike: React.FC<DoubleTapToLikeProps> = ({
  isLiked,
  onLike,
  onSingleTap,
  onDoubleTap,
  fillContainer = true,
  children,
}) => {
  const [hearts, setHearts] = useState<FloatingHeart[]>([]);
  const heartIdRef = useRef<number>(0);
  const doubleTapRef = useRef<any>(null);

  const onSingleTapEvent = (event: any) => {
    if (event.nativeEvent.state === State.ACTIVE) {
      if (onSingleTap) onSingleTap();
    }
  };

  const onDoubleTapEvent = (event: any) => {
    if (event.nativeEvent.state === State.ACTIVE) {
      const { x, y } = event.nativeEvent;
      const id = heartIdRef.current++;
      const gradient = GRADIENTS[Math.floor(Math.random() * GRADIENTS.length)];
      const anim = new Animated.Value(0);

      setHearts(prev => [...prev, { id, x, y, gradient, anim }]);

      Animated.timing(anim, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }).start(() => {
        setHearts(prev => prev.filter(h => h.id !== id));
      });

      if (onDoubleTap) onDoubleTap();

      if (onLike && !isLiked) {
        onLike();
      }
    }
  };

  return (
    <GestureHandlerRootView
      style={[
        styles.container,
        fillContainer ? styles.fillContainer : styles.contentContainer,
      ]}>
      <TapGestureHandler
        onHandlerStateChange={onSingleTapEvent}
        waitFor={doubleTapRef}
      >
        <TapGestureHandler
          ref={doubleTapRef}
          onHandlerStateChange={onDoubleTapEvent}
          numberOfTaps={2}
        >
          <View style={fillContainer ? styles.fillContent : styles.content}>
            {children}
          </View>
        </TapGestureHandler>
      </TapGestureHandler>

      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        {hearts.map(heart => {
          const scale = heart.anim.interpolate({
            inputRange: [0, 0.15, 0.8, 1],
            outputRange: [0, 1.2, 1, 0.8],
          });
          const translateY = heart.anim.interpolate({
            inputRange: [0, 1],
            outputRange: [0, -60],
          });
          const opacity = heart.anim.interpolate({
            inputRange: [0, 0.1, 0.8, 1],
            outputRange: [0, 1, 1, 0],
          });
          const rotateAngle = (heart.id % 2 === 0 ? 15 : -15) + 'deg';

          return (
            <Animated.View
              key={heart.id}
              style={[
                styles.heartContainer,
                {
                  left: heart.x - 45,
                  top: heart.y - 45,
                  opacity,
                  transform: [{ translateY }, { scale }, { rotate: rotateAngle }],
                },
              ]}
            >
              <Svg width="90" height="90" viewBox="0 0 24 24">
                <Defs>
                  <LinearGradient id={`grad-${heart.id}`} x1="0" y1="0" x2="1" y2="1">
                    {heart.gradient.map((stop, index) => (
                      <Stop key={index} offset={stop.offset} stopColor={stop.color} />
                    ))}
                  </LinearGradient>
                </Defs>
                <Path
                  fill={`url(#grad-${heart.id})`}
                  d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78z"
                />
              </Svg>
            </Animated.View>
          );
        })}
      </View>
    </GestureHandlerRootView>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  fillContainer: {
    height: '100%',
  },
  contentContainer: {
    alignSelf: 'stretch',
  },
  content: {
    width: '100%',
  },
  fillContent: {
    flex: 1,
  },
  heartContainer: {
    position: 'absolute',
    width: 90,
    height: 90,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
