// ─────────────────────────────────────────────
//  PostImage — Full-width post image with fade overlay
// ─────────────────────────────────────────────
import React, { useState } from 'react';
import {
  View, Image, ActivityIndicator, StyleSheet, Dimensions,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { Colors }    from '../../theme/colors';
import { Gradients } from '../../theme/gradients';

interface PostImageProps {
  uri:          string;
  aspectRatio?: number; // width/height, default 1
}

const SCREEN_W = Dimensions.get('window').width;
const CARD_W   = SCREEN_W - 32; // 16 margin each side

export const PostImage: React.FC<PostImageProps> = React.memo(({ uri, aspectRatio = 1 }) => {
  const [loading, setLoading] = useState(true);
  const imageHeight = CARD_W / aspectRatio;

  return (
    <View style={[styles.wrapper, { height: imageHeight }]}>
      <Image
        source={{ uri }}
        style={StyleSheet.absoluteFill}
        resizeMode="cover"
        onLoad={() => setLoading(false)}
      />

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
});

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
