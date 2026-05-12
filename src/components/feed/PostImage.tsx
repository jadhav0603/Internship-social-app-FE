// ─────────────────────────────────────────────
//  PostImage — Full-width post image with fade overlay
// ─────────────────────────────────────────────
import React, { useEffect, useState } from 'react';
import {
  View, Image, ActivityIndicator, StyleSheet, Dimensions, Pressable,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Video from 'react-native-video';
import Svg, { Path, Line } from 'react-native-svg';
import { Colors }    from '../../theme/colors';
import { Gradients } from '../../theme/gradients';

interface PostImageProps {
  uri:          string;
  aspectRatio?: number; // width/height, default 1
  mediaType?: 'image' | 'video';
  posterUri?: string;
  shouldPlay?: boolean;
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

const PlayIcon: React.FC = () => (
  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
    <Path
      d="M9 7L18 12L9 17V7Z"
      stroke={Colors.text.primary}
      strokeWidth={2.4}
      strokeLinejoin="round"
      strokeLinecap="round"
      fill={Colors.text.primary}
    />
  </Svg>
);

export const PostImage: React.FC<PostImageProps> = ({
  uri,
  aspectRatio = 1,
  mediaType = 'image',
  posterUri,
  shouldPlay = false,
}) => {
  const [loading, setLoading] = useState(true);
  const [isPausedByUser, setIsPausedByUser] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  // Clamp aspect ratio to prevent overly lengthy cards (min 0.8 = 4:5 ratio)
  const clampedAspectRatio = Math.max(0.8, Math.min(1.91, aspectRatio));
  const imageHeight = CARD_W / clampedAspectRatio;
  const isVideo = mediaType === 'video' ;
  const fallbackImageUri = posterUri || uri;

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

  return (
    <View style={[styles.wrapper, { height: imageHeight }]}>
      {isVideo ? (
        <>
          {shouldPlay ? (
            <Video
              source={{ uri }}
              style={StyleSheet.absoluteFill}
              pointerEvents="none"
              useTextureView
              resizeMode="cover"
              repeat
              paused={isPaused}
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
              source={{ uri: fallbackImageUri }}
              style={StyleSheet.absoluteFill}
              resizeMode="cover"
              onLoad={() => setLoading(false)}
              onError={() => setLoading(false)}
            />
          )}
          <Pressable
            style={styles.videoTapLayer}
            onPress={handleVideoPress}
            pointerEvents="box-none">
            {isPaused ? (
              <View pointerEvents="none" style={styles.playBadge}>
                <PlayIcon />
              </View>
            ) : null}
          </Pressable>

          <Pressable
            style={styles.soundButton}
            onPress={handleSoundPress}
            accessibilityRole="button"
            accessibilityLabel={isMuted ? 'Sound off' : 'Sound on'}>
            <SoundIcon muted={isMuted} />
          </Pressable>
        </>
      ) : (
        <Image
          source={{ uri: fallbackImageUri }}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
          onLoad={() => setLoading(false)}
          onError={() => setLoading(false)}
        />
      )}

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

  bottomFade: {
    position: 'absolute',
    bottom:   0,
    left:     0,
    right:    0,
    height:   80,
  },

  videoTapLayer: {
    ...StyleSheet.absoluteFill,
    zIndex: 1,
    elevation: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  playBadge: {
    marginTop: 300,
    minWidth: 76,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.55)',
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
