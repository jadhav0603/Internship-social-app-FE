import React, { useMemo, useRef, useState, useEffect, useCallback } from 'react';
import {
  LayoutChangeEvent,
  View,
  useWindowDimensions,
  Text,
  Image,
  Animated,
  PanResponder,
  TouchableOpacity,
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
  containerHeight?: number;
}

const MAX_RETRY_COUNT = 2;
const MIN_ZOOM_SCALE = 1;
const MAX_ZOOM_SCALE = 3;
const OVERLAY_AUTO_HIDE_MS = 3000;

const getPlayableUrl = (rawUrl: string) => encodeURI(rawUrl.trim());

export const ReelPlayer: React.FC<ReelPlayerProps> = ({
  url,
  thumbnailUrl,
  isVisible,
  shouldPreload = isVisible,
  onDoubleTap,
  containerHeight,
}) => {
  const { width, height: windowHeight } = useWindowDimensions();
  const height = containerHeight || windowHeight;
  const isPortrait = height >= width;
  const videoRef = useRef<any>(null);
  const [loading, setLoading] = useState(true);
  const [isReadyForDisplay, setIsReadyForDisplay] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [layout, setLayout] = useState({ width: 0, height: 0 });
  const [isPaused, setIsPaused] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [showControlOverlay, setShowControlOverlay] = useState(false);
  const overlayOpacity = useRef(new Animated.Value(0)).current;
  const overlayTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const playableUrl = useMemo(() => getPlayableUrl(url), [url]);
  const pinchStartDistanceRef = useRef(0);
  const pinchStartScaleRef = useRef(1);
  const currentScaleRef = useRef(1);
  const videoScale = useRef(new Animated.Value(1)).current;
  const playerSize = { width, height };
  const hasMeasuredLayout = layout.width > 0 && layout.height > 0;
  const videoSize = hasMeasuredLayout ? layout : playerSize;

  const handleLayout = (event: LayoutChangeEvent) => {
    const nextLayout = event.nativeEvent.layout;
    const nextWidth = Math.round(nextLayout.width);
    const nextHeight = Math.round(nextLayout.height);
    if (nextWidth > 0 && nextHeight > 0) {
      setLayout((current) => {
        if (current.width === nextWidth && current.height === nextHeight) return current;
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
      setIsPaused(false);
      setShowControlOverlay(false);
      currentScaleRef.current = 1;
      pinchStartScaleRef.current = 1;
      videoScale.setValue(1);
    }
  }, [playableUrl, videoScale]);

  useEffect(() => {
    if (!isVisible) {
      setIsPaused(false);
      setShowControlOverlay(false);
    }
  }, [isVisible]);

  // Auto-hide overlay after timeout
  const scheduleOverlayHide = useCallback(() => {
    if (overlayTimerRef.current) clearTimeout(overlayTimerRef.current);
    overlayTimerRef.current = setTimeout(() => {
      Animated.timing(overlayOpacity, { toValue: 0, duration: 250, useNativeDriver: true }).start(() => {
        setShowControlOverlay(false);
      });
    }, OVERLAY_AUTO_HIDE_MS);
  }, [overlayOpacity]);

  const showOverlay = useCallback(() => {
    setShowControlOverlay(true);
    overlayOpacity.setValue(0);
    Animated.timing(overlayOpacity, { toValue: 1, duration: 200, useNativeDriver: true }).start();
    scheduleOverlayHide();
  }, [overlayOpacity, scheduleOverlayHide]);

  const hideOverlay = useCallback(() => {
    if (overlayTimerRef.current) clearTimeout(overlayTimerRef.current);
    Animated.timing(overlayOpacity, { toValue: 0, duration: 200, useNativeDriver: true }).start(() => {
      setShowControlOverlay(false);
    });
  }, [overlayOpacity]);

  const handleSingleTap = useCallback(() => {
    setIsPaused((prev) => !prev);
    showOverlay();
  }, [showOverlay]);

  const handleTogglePause = useCallback(() => {
    setIsPaused((prev) => !prev);
    scheduleOverlayHide();
  }, [scheduleOverlayHide]);

  const handleToggleMute = useCallback(() => {
    setIsMuted((prev) => !prev);
    scheduleOverlayHide();
  }, [scheduleOverlayHide]);

  useEffect(() => {
    return () => { if (overlayTimerRef.current) clearTimeout(overlayTimerRef.current); };
  }, []);

  const getTouchDistance = (touches: any[]) => {
    if (touches.length < 2) return 0;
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
      if (!pinchStartDistanceRef.current || !distance) return;
      const pinchRatio = distance / pinchStartDistanceRef.current;
      const nextScale = Math.min(MAX_ZOOM_SCALE, Math.max(MIN_ZOOM_SCALE, pinchStartScaleRef.current * pinchRatio));
      currentScaleRef.current = nextScale;
      videoScale.setValue(nextScale);
    },
    onPanResponderRelease: () => { pinchStartDistanceRef.current = 0; },
    onPanResponderTerminate: () => { pinchStartDistanceRef.current = 0; },
  }), [videoScale]);

  if (!playableUrl) return null;

  if (!isPortrait || !shouldPreload) {
    return (
      <View style={[styles.container, playerSize]} onLayout={handleLayout}>
        {thumbnailUrl ? <Image source={{ uri: thumbnailUrl }} style={styles.thumbnail} resizeMode="cover" /> : null}
      </View>
    );
  }

  return (
    <DoubleTapToLike onDoubleTap={onDoubleTap} onSingleTap={handleSingleTap}>
      <View style={[styles.container, playerSize]} onLayout={handleLayout} {...pinchResponder.panHandlers}>
        <Animated.View style={[styles.scaledContent, { transform: [{ scale: videoScale }] }]}>
          {shouldPreload ? (
            <Video
              key={`${playableUrl}-${videoSize.width}x${videoSize.height}-${retryCount}`}
              ref={videoRef}
              source={{ uri: playableUrl, headers: { Range: 'bytes=0-' } }}
              style={[styles.video, videoSize]}
              resizeMode="cover"
              repeat={true}
              paused={!isVisible || isPaused}
              muted={isMuted}
              onLoad={() => { setHasError(false); setIsReadyForDisplay(true); setLoading(false); }}
              onReadyForDisplay={() => { setHasError(false); setIsReadyForDisplay(true); setLoading(false); }}
              onBuffer={({ isBuffering }: { isBuffering: boolean }) => { if (isVisible && !hasError) setLoading(isBuffering); }}
              onError={() => {
                setLoading(false); setIsReadyForDisplay(false);
                if (retryCount < MAX_RETRY_COUNT) { setRetryCount((c) => c + 1); return; }
                setHasError(true);
              }}
              playInBackground={false}
              playWhenInactive={false}
              ignoreSilentSwitch="ignore"
              useTextureView={true}
              bufferConfig={{ minBufferMs: 15000, maxBufferMs: 50000, bufferForPlaybackMs: 250, bufferForPlaybackAfterRebufferMs: 500 }}
            />
          ) : null}
          {(loading || hasError || !isReadyForDisplay) && thumbnailUrl ? (
            <Image source={{ uri: thumbnailUrl }} style={styles.thumbnail} resizeMode="cover" />
          ) : null}
        </Animated.View>

        {hasError && !thumbnailUrl && (
          <View style={styles.overlay}>
            <Text style={styles.errorText}>Video unavailable</Text>
          </View>
        )}

        {/* ─── Center Control Overlay (Pause/Play + Mute/Unmute) ───── */}
        {showControlOverlay && (
          <Animated.View style={[styles.controlOverlay, { opacity: overlayOpacity }]}>
            <View style={styles.controlPanel}>
              <TouchableOpacity style={styles.controlOption} onPress={handleTogglePause} activeOpacity={0.7}>
                <View style={styles.controlIconBg}>
                  {isPaused ? (
                    <Svg width={28} height={28} viewBox="0 0 24 24" fill="#fff"><Path d="M8 5v14l11-7z" /></Svg>
                  ) : (
                    <Svg width={28} height={28} viewBox="0 0 24 24" fill="#fff"><Path d="M6 4h4v16H6zM14 4h4v16h-4z" /></Svg>
                  )}
                </View>
                <Text style={styles.controlLabel}>{isPaused ? 'Play' : 'Pause'}</Text>
              </TouchableOpacity>

              <View style={styles.controlDivider} />

              <TouchableOpacity style={styles.controlOption} onPress={handleToggleMute} activeOpacity={0.7}>
                <View style={styles.controlIconBg}>
                  {isMuted ? (
                    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2}>
                      <Path d="M11 5L6 9H2v6h4l5 4V5z" strokeLinecap="round" strokeLinejoin="round" />
                      <Path d="M23 9l-6 6M17 9l6 6" strokeLinecap="round" strokeLinejoin="round" />
                    </Svg>
                  ) : (
                    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2}>
                      <Path d="M11 5L6 9H2v6h4l5 4V5z" strokeLinecap="round" strokeLinejoin="round" />
                      <Path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07" strokeLinecap="round" strokeLinejoin="round" />
                    </Svg>
                  )}
                </View>
                <Text style={styles.controlLabel}>{isMuted ? 'Unmute' : 'Mute'}</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        )}
      </View>
    </DoubleTapToLike>
  );
};
