import React, {memo, useEffect, useRef, useState} from 'react';
import {
  Animated,
  ImageResizeMode,
  ImageStyle,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';

type SearchFadeImageProps = {
  imageStyle?: StyleProp<ImageStyle>;
  resizeMode?: ImageResizeMode;
  style?: StyleProp<ViewStyle>;
  tintColor?: string;
  uri?: string;
};

const SearchFadeImageComponent = ({
  imageStyle,
  resizeMode = 'cover',
  style,
  tintColor = 'rgba(255, 255, 255, 0.05)',
  uri,
}: SearchFadeImageProps) => {
  const opacity = useRef(new Animated.Value(0)).current;
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    opacity.setValue(0);
    setLoaded(false);
  }, [opacity, uri]);

  if (!uri) {
    return <View style={[styles.placeholder, {backgroundColor: tintColor}, style]} />;
  }

  const handleLoad = () => {
    setLoaded(true);

    Animated.timing(opacity, {
      toValue: 1,
      duration: 220,
      useNativeDriver: true,
    }).start();
  };

  return (
    <View style={[styles.imageShell, {backgroundColor: tintColor}, style]}>
      {!loaded ? <View style={[StyleSheet.absoluteFill, styles.placeholder]} /> : null}
      <Animated.Image
        onLoad={handleLoad}
        resizeMode={resizeMode}
        source={{uri}}
        style={[StyleSheet.absoluteFill, imageStyle, {opacity}]}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  imageShell: {
    overflow: 'hidden',
  },
  placeholder: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
});

export const SearchFadeImage = memo(SearchFadeImageComponent);
