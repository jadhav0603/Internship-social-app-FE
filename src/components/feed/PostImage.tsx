// ─────────────────────────────────────────────
//  PostImage — Full-width post image with fade overlay
// ─────────────────────────────────────────────
import React, { useState } from 'react';
import {
  View, Image, ActivityIndicator, StyleSheet, Dimensions, UIManager,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Video from 'react-native-video';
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
const HAS_NATIVE_VIDEO_VIEW = Boolean(UIManager.getViewManagerConfig?.('RCTVideo'));

export const PostImage: React.FC<PostImageProps> = ({
  uri,
  aspectRatio = 1,
  mediaType = 'image',
  posterUri,
  shouldPlay = false,
}) => {
  const [loading, setLoading] = useState(true);
  // Clamp aspect ratio to prevent overly lengthy cards (min 0.8 = 4:5 ratio)
  const clampedAspectRatio = Math.max(0.8, Math.min(1.91, aspectRatio));
  const imageHeight = CARD_W / clampedAspectRatio;
  const isVideo = mediaType === 'video' && HAS_NATIVE_VIDEO_VIEW;
  const fallbackImageUri = posterUri || uri;

  return (
    <View style={[styles.wrapper, { height: imageHeight }]}>
      {isVideo ? (
        <Video
          source={{ uri }}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
          repeat
          paused={!shouldPlay}
          muted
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
});
