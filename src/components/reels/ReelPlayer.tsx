import React, { useRef, useState, useEffect } from 'react';
import {
  LayoutChangeEvent,
  StyleSheet,
  View,
  useWindowDimensions,
  TouchableWithoutFeedback,
  Text,
  Image,
} from 'react-native';
import Video from 'react-native-video';

interface ReelPlayerProps {
  url: string;
  thumbnailUrl?: string;
  isVisible: boolean;
  shouldPreload?: boolean;
}

export const ReelPlayer: React.FC<ReelPlayerProps> = ({
  url,
  thumbnailUrl,
  isVisible,
  shouldPreload = isVisible,
}) => {
  const { width, height } = useWindowDimensions();
  const isPortrait = height >= width;
  const videoRef = useRef<any>(null);
  const [loading, setLoading] = useState(true);
  const [isReadyForDisplay, setIsReadyForDisplay] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [layout, setLayout] = useState({ width: 0, height: 0 });
  const playerSize = {
    width,
    height,
  };
  const hasMeasuredLayout = layout.width > 0 && layout.height > 0;
  const videoSize = hasMeasuredLayout ? layout : playerSize;

  const handleLayout = (event: LayoutChangeEvent) => {
    const nextLayout = event.nativeEvent.layout;
    const nextWidth = Math.round(nextLayout.width);
    const nextHeight = Math.round(nextLayout.height);

    if (nextWidth > 0 && nextHeight > 0) {
      setLayout((current) => {
        if (current.width === nextWidth && current.height === nextHeight) {
          return current;
        }

        return { width: nextWidth, height: nextHeight };
      });
    }
  };

  useEffect(() => {
    if (url) {
      console.log('[ReelPlayer] Attempting to load:', url);
      setHasError(false);
      setIsReadyForDisplay(false);
      setLoading(true);
    }
  }, [url]);

  if (!url) return null;

  if (!isPortrait) {
    return (
      <View style={[styles.container, playerSize]} onLayout={handleLayout}>
        {thumbnailUrl ? (
          <Image source={{ uri: thumbnailUrl }} style={styles.thumbnail} resizeMode="cover" />
        ) : null}
      </View>
    );
  }

  if (!shouldPreload) {
    return (
      <View style={[styles.container, playerSize]} onLayout={handleLayout}>
        {thumbnailUrl ? (
          <Image source={{ uri: thumbnailUrl }} style={styles.thumbnail} resizeMode="cover" />
        ) : null}
      </View>
    );
  }

  return (
    <TouchableWithoutFeedback onPress={() => {}}>
      <View style={[styles.container, playerSize]} onLayout={handleLayout}>
        {hasMeasuredLayout ? (
          <Video
            key={`${url}-${videoSize.width}x${videoSize.height}`}
            ref={videoRef}
            source={{
              uri: url,
              // Standard headers to help with connection stability
              headers: {
                'Range': 'bytes=0-',
              },
            }}
            style={[styles.video, videoSize]}
            resizeMode="cover"
            repeat={true}
            paused={!isVisible}
            muted={!isReadyForDisplay}
            onLoad={() => {
              console.log('[ReelPlayer] Successfully loaded video');
            }}
            onReadyForDisplay={() => {
              setIsReadyForDisplay(true);
              setLoading(false);
            }}
            onBuffer={({ isBuffering }) => {
              if (isVisible) {
                setLoading(isBuffering);
              }
            }}
            onError={(e) => {
              console.error('[ReelPlayer] Playback Error:', e);
              setHasError(true);
              setLoading(false);
            }}
            playInBackground={false}
            playWhenInactive={false}
            ignoreSilentSwitch="ignore"
            useTextureView={true}
            bufferConfig={{
              minBufferMs: 15000,
              maxBufferMs: 50000,
              bufferForPlaybackMs: 250,
              bufferForPlaybackAfterRebufferMs: 500,
            }}
          />
        ) : null}

        {loading && thumbnailUrl ? (
          <Image source={{ uri: thumbnailUrl }} style={styles.thumbnail} resizeMode="cover" />
        ) : null}

        {hasError && (
          <View style={styles.overlay}>
            <Text style={styles.errorText}>⚠️ Video Connection Failed</Text>
            <Text style={styles.retrySubtext}>URL: {url.substring(0, 30)}...</Text>
          </View>
        )}
      </View>
    </TouchableWithoutFeedback>
  );
};

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#000',
    zIndex: 0,
    elevation: 0,
  },
  video: {
    width: '100%',
    height: '100%',
    zIndex: 0,
    elevation: 0,
  },
  thumbnail: {
    ...StyleSheet.absoluteFill,
    width: '100%',
    height: '100%',
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  errorText: {
    color: '#ff4d4d',
    fontWeight: 'bold',
    fontSize: 16,
  },
  retrySubtext: {
    color: '#fff',
    fontSize: 10,
    marginTop: 8,
    opacity: 0.6,
  },
});
