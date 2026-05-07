import React, { useRef, useState, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Dimensions,
  TouchableWithoutFeedback,
  ActivityIndicator,
  Text,
} from 'react-native';
import Video from 'react-native-video';

const { width, height } = Dimensions.get('window');

interface ReelPlayerProps {
  url: string;
  isVisible: boolean;
}

export const ReelPlayer: React.FC<ReelPlayerProps> = ({ url, isVisible }) => {
  const videoRef = useRef<any>(null);
  const [loading, setLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    if (isVisible) {
      setHasError(false);
    }
  }, [isVisible]);

  if (!url) return null;

  return (
    <TouchableWithoutFeedback onPress={() => {}}>
      <View style={styles.container}>
        <Video
          ref={videoRef}
          source={{ 
            uri: url,
            headers: {
              'User-Agent': 'Mozilla/5.0 (Linux; Android 10; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/87.0.4280.141 Mobile Safari/537.36',
              'Referer': 'https://www.google.com/'
            }
          }}
          style={styles.video}
          resizeMode="cover"
          repeat={true}
          paused={!isVisible}
          muted={false}
          onLoad={() => setLoading(false)}
          onBuffer={({ isBuffering }) => setLoading(isBuffering)}
          onError={(e) => {
            console.error('[ReelPlayer] Error:', e);
            setHasError(true);
            setLoading(false);
          }}
          playInBackground={false}
          playWhenInactive={true}
          ignoreSilentSwitch="ignore"
          useTextureView={true}
          volume={1.0}
        />

        {loading && !hasError && (
          <View style={styles.overlay}>
            <ActivityIndicator size="large" color="#ffffff" />
          </View>
        )}

        {hasError && (
          <View style={styles.overlay}>
            <Text style={styles.errorText}>⚠️ Video playback failed</Text>
          </View>
        )}
      </View>
    </TouchableWithoutFeedback>
  );
};

const styles = StyleSheet.create({
  container: {
    width: width,
    height: height,
    backgroundColor: '#000',
  },
  video: {
    width: '100%',
    height: '100%',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.2)',
  },
  errorText: {
    color: '#ff4d4d',
    fontWeight: 'bold',
  },
});
