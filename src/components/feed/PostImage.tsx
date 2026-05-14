// ─────────────────────────────────────────────
//  PostImage — Full-width post image with fade overlay
// ─────────────────────────────────────────────
import React, { useState, useEffect, useRef } from 'react';
import {
  View, Image, ActivityIndicator, StyleSheet, Dimensions, Pressable, Animated,
} from 'react-native';
import FastImage from '@d11/react-native-fast-image';
import LinearGradient from 'react-native-linear-gradient';
import Video from 'react-native-video';
import Svg, { Path, Line } from 'react-native-svg';
import { Colors }    from '../../theme/colors';
import { Gradients } from '../../theme/gradients';
import { DoubleTapToLike } from '../common/DoubleTapToLike';

interface PostImageProps {
  uri:          string;
  aspectRatio?: number; // width/height, default 1
  mediaType?: 'image' | 'video';
  posterUri?: string;
  shouldPlay?: boolean;
  isLiked?: boolean;
  onLike?: () => void;
}

const SCREEN_W = Dimensions.get('window').width;
const CARD_W   = SCREEN_W - 16; // 8 margin each side (Spacing.sm)

const SoundIcon: React.FC<{ muted: boolean }> = ({ muted }) => (
  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
    <Path
      d="M4 10H8L13 6V18L8 14H4V10Z"
      stroke={Colors.text.primary}
      strokeWidth={2}
      strokeLinejoin="round"
    />
    {muted ? (
      <>
        <Line
          x1="17"
          y1="9"
          x2="21"
          y2="15"
          stroke={Colors.text.primary}
          strokeWidth={2}
          strokeLinecap="round"
        />
        <Line
          x1="21"
          y1="9"
          x2="17"
          y2="15"
          stroke={Colors.text.primary}
          strokeWidth={2}
          strokeLinecap="round"
        />
      </>
    ) : (
      <>
        <Path
          d="M17 9C18.3333 10.3333 18.3333 13.6667 17 15"
          stroke={Colors.text.primary}
          strokeWidth={2}
          strokeLinecap="round"
        />
        <Path
          d="M19.5 6.5C22.8333 9.83333 22.8333 14.1667 19.5 17.5"
          stroke={Colors.text.primary}
          strokeWidth={2}
          strokeLinecap="round"
        />
      </>
    )}
  </Svg>
);

const PlayIcon = () => (
  <Svg width={50} height={50} viewBox="0 0 24 24" fill="rgba(255,255,255,0.9)">
    <Path d="M8 5v14l11-7z" />
  </Svg>
);

const PauseIcon = () => (
  <Svg width={50} height={50} viewBox="0 0 24 24" fill="rgba(255,255,255,0.9)">
    <Path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
  </Svg>
);

export const PostImage: React.FC<PostImageProps> = ({
  uri,
  aspectRatio = 1,
  mediaType = 'image',
  posterUri,
  shouldPlay = false,
  isLiked,
  onLike,
}) => {
  const [loading, setLoading] = useState(true);
  const [isMuted, setIsMuted] = useState(true);
  const [isManualPaused, setIsManualPaused] = useState(false);
  const [showIndicator, setShowIndicator] = useState(false);
  const indicatorAnim = useRef(new Animated.Value(0)).current;
  
  const [isPausedByUser, setIsPausedByUser] = useState(false);
  // Clamp aspect ratio to prevent overly lengthy cards (min 0.8 = 4:5 ratio)
  const clampedAspectRatio = Math.max(0.8, Math.min(1.91, aspectRatio));
  const imageHeight = CARD_W / clampedAspectRatio;
  const isVideo = mediaType === 'video' ;
  const fallbackImageUri = posterUri || uri;

  useEffect(() => {
    if (!shouldPlay) {
      setIsManualPaused(false);
    }
  }, [shouldPlay]);

  const togglePause = () => {
    if (!isVideo) return;
    
    const nextPaused = !isManualPaused;
    setIsManualPaused(nextPaused);
    
    // Show indicator
    setShowIndicator(true);
    indicatorAnim.setValue(0);
    Animated.sequence([
      Animated.timing(indicatorAnim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.delay(400),
      Animated.timing(indicatorAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => setShowIndicator(false));
  };

  useEffect(() => {
    setLoading(true);
  }, [fallbackImageUri, uri]);

  useEffect(() => {
    if (!shouldPlay) {
      setIsPausedByUser(false);
    }
  }, [shouldPlay]);

  const isPaused = !shouldPlay || isPausedByUser;

  const handleVideoPress = () => {
    setIsPausedByUser((prev) => !prev);
  };

  const handleSoundPress = () => {
    setIsMuted((prev) => !prev);
  };

  const indicatorStyle = {
    opacity: indicatorAnim,
    transform: [
      {
        scale: indicatorAnim.interpolate({
          inputRange: [0, 1],
          outputRange: [0.5, 1],
        }),
      },
    ],
  };

  return (
    <View style={[styles.wrapper, { height: imageHeight }]}>
      <DoubleTapToLike
        isLiked={isLiked}
        onLike={onLike}
        onSingleTap={togglePause}
      >
        {isVideo ? (
          <>
            {shouldPlay ? (
              <Video
                source={{uri}}
                style={StyleSheet.absoluteFill}
                pointerEvents="none"
                useTextureView
                resizeMode="cover"
                repeat
                paused={!shouldPlay || isManualPaused}
                muted={isMuted}
                controls={false}
                ignoreSilentSwitch="ignore"
                playInBackground={false}
                playWhenInactive={false}
                poster={posterUri}
                posterResizeMode="cover"
                onLoadStart={() => setLoading(true)}
                onLoad={() => setLoading(false)}
                onError={() => setLoading(false)}
              />
            ) : (
              <Image
                source={{uri: fallbackImageUri}}
                style={StyleSheet.absoluteFill}
                resizeMode="cover"
                onLoad={() => setLoading(false)}
                onError={() => setLoading(false)}
              />
            )}

            {showIndicator && (
              <Animated.View style={[styles.indicatorOverlay, indicatorStyle]}>
                {isManualPaused ? <PauseIcon /> : <PlayIcon />}
              </Animated.View>
            )}

            <Pressable
              style={styles.soundButton}
              onPress={handleSoundPress}
              accessibilityRole="button"
              accessibilityLabel={isMuted ? 'Sound off' : 'Sound on'}>
              <SoundIcon muted={isMuted} />
            </Pressable>
          </>
        ) : (
          <FastImage
            source={{
              uri: fallbackImageUri,
              priority: FastImage.priority.normal,
              cache: FastImage.cacheControl.immutable,
            }}
            style={StyleSheet.absoluteFill}
            resizeMode={FastImage.resizeMode.cover}
            onLoad={() => setLoading(false)}
            onError={() => setLoading(false)}
          />
        )}
      </DoubleTapToLike>

      {loading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator color={Colors.accent.purple} />
        </View>
      )}

      {/* Bottom fade gradient */}
      <LinearGradient
        colors={Gradients.cardOverlay as unknown as string[]}
        style={styles.bottomFade}
        pointerEvents="none"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    width:      '100%',
    overflow:   'hidden',
    backgroundColor: Colors.bg.tertiary,
  },

  loadingOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems:     'center',
    justifyContent: 'center',
    backgroundColor: Colors.bg.tertiary,
  },

  indicatorOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },

  bottomFade: {
    position: 'absolute',
    bottom:   0,
    left:     0,
    right:    0,
    height:   80,
  },

  soundButton: {
    position: 'absolute',
    bottom: 14,
    right: 14,
    zIndex: 2,
    width: 38,
    height: 38,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
});
