import React, { useMemo, useRef, useState, useEffect } from 'react';
import {
  LayoutChangeEvent,
  View,
  useWindowDimensions,
  TouchableWithoutFeedback,
  Text,
  Image,
  Animated,
  PanResponder,
} from 'react-native';
import Video from 'react-native-video';
import Svg, { Path } from 'react-native-svg';
import { styles } from './ReelPlayer.styles';
import { DoubleTapToLike } from '../common/DoubleTapToLike';

interface ReelPlayerProps {
  url: string;
  thumbnailUrl?: string;
  isVisible: boolean;
  shouldPreload?: boolean;
  onDoubleTap?: () => void;
}

const MAX_RETRY_COUNT = 2;
const MIN_ZOOM_SCALE = 1;
const MAX_ZOOM_SCALE = 3;

const getPlayableUrl = (rawUrl: string) => encodeURI(rawUrl.trim());

export const ReelPlayer: React.FC<ReelPlayerProps> = ({
  url,
  thumbnailUrl,
  isVisible,
  shouldPreload = isVisible,
  onDoubleTap,
}) => {
  const [isPaused, setIsPaused] = useState(false);
  const { width, height } = useWindowDimensions();
  const isPortrait = height >= width;
  const videoRef = useRef<any>(null);
  const [loading, setLoading] = useState(true);
  const [isReadyForDisplay, setIsReadyForDisplay] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [layout, setLayout] = useState({ width: 0, height: 0 });
  const playableUrl = useMemo(() => getPlayableUrl(url), [url]);
  const pinchStartDistanceRef = useRef(0);
  const pinchStartScaleRef = useRef(1);
  const currentScaleRef = useRef(1);
  const videoScale = useRef(new Animated.Value(1)).current;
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
    if (playableUrl) {
      setHasError(false);
      setIsReadyForDisplay(false);
      setLoading(true);
      setRetryCount(0);
      currentScaleRef.current = 1;
      pinchStartScaleRef.current = 1;
      videoScale.setValue(1);
      setIsPaused(false);
    }
  }, [playableUrl, videoScale]);

  useEffect(() => {
    if (!isVisible) {
      setIsPaused(false);
    }
  }, [isVisible]);



  const getTouchDistance = (touches: any[]) => {
    if (touches.length < 2) {
      return 0;
    }

    const [first, second] = touches;
    const dx = first.pageX - second.pageX;
    const dy = first.pageY - second.pageY;
    return Math.sqrt(dx * dx + dy * dy);
  };

  const pinchResponder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: (event) => event.nativeEvent.touches.length >= 2,
    onMoveShouldSetPanResponder: (event) => event.nativeEvent.touches.length >= 2,
    onPanResponderGrant: (event) => {
      pinchStartDistanceRef.current = getTouchDistance(event.nativeEvent.touches);
      pinchStartScaleRef.current = currentScaleRef.current;
    },
    onPanResponderMove: (event) => {
      const distance = getTouchDistance(event.nativeEvent.touches);

      if (!pinchStartDistanceRef.current || !distance) {
        return;
      }

      const pinchRatio = distance / pinchStartDistanceRef.current;
      const nextScale = Math.min(
        MAX_ZOOM_SCALE,
        Math.max(MIN_ZOOM_SCALE, pinchStartScaleRef.current * pinchRatio),
      );
      currentScaleRef.current = nextScale;
      videoScale.setValue(nextScale);
    },
    onPanResponderRelease: () => {
      pinchStartDistanceRef.current = 0;
    },
    onPanResponderTerminate: () => {
      pinchStartDistanceRef.current = 0;
    },
  }), [videoScale]);

  if (!playableUrl) return null;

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
    <DoubleTapToLike onDoubleTap={onDoubleTap} onSingleTap={() => setIsPaused(prev => !prev)}>
      <View style={[styles.container, playerSize]} onLayout={handleLayout} {...pinchResponder.panHandlers}>
        <Animated.View style={[styles.scaledContent, { transform: [{ scale: videoScale }] }]}>
          {shouldPreload ? (
            <Video
              key={`${playableUrl}-${videoSize.width}x${videoSize.height}-${retryCount}`}
              ref={videoRef}
              source={{
                uri: playableUrl,
                headers: {
                  Range: 'bytes=0-',
                },
              }}
              style={[styles.video, videoSize]}
              resizeMode="cover"
              repeat={true}
              paused={!isVisible || isPaused}
              muted={false}
              onLoad={() => {
                setHasError(false);
                setIsReadyForDisplay(true);
                setLoading(false);
              }}
              onReadyForDisplay={() => {
                setHasError(false);
                setIsReadyForDisplay(true);
                setLoading(false);
              }}
              onBuffer={({ isBuffering }) => {
                if (isVisible && !hasError) {
                  setLoading(isBuffering);
                }
              }}
              onError={() => {
                setLoading(false);
                setIsReadyForDisplay(false);

                if (retryCount < MAX_RETRY_COUNT) {
                  setRetryCount((count) => count + 1);
                  return;
                }

                setHasError(true);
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

          {(loading || hasError || !isReadyForDisplay) && thumbnailUrl ? (
            <Image source={{ uri: thumbnailUrl }} style={styles.thumbnail} resizeMode="cover" />
          ) : null}
        </Animated.View>

        {isPaused && isVisible && !loading && !hasError && isReadyForDisplay && (
          <View style={styles.pauseIconContainer} pointerEvents="none">
            <View style={styles.playButtonCircle}>
              <Svg width="36" height="36" viewBox="0 0 24 24" fill="#ffffff" style={{ marginLeft: 4 }}>
                <Path d="M8 5v14l11-7z" />
              </Svg>
            </View>
          </View>
        )}

        {hasError && !thumbnailUrl && (
          <View style={styles.overlay}>
            <Text style={styles.errorText}>Video unavailable</Text>
          </View>
        )}
      </View>
    </DoubleTapToLike>
  );
};
