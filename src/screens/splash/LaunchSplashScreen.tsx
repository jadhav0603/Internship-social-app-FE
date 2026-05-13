import React, {useMemo} from 'react';
import {Dimensions, Image, ImageBackground, StyleSheet, View} from 'react-native';

const splashBackground = require('../../assets/images/splash screen/splash-background.png');
const splashLogo = require('../../assets/images/splash screen/splash-logo.png');

export const LaunchSplashScreen: React.FC = () => {
  const {width, height} = Dimensions.get('window');

  const logoSize = useMemo(
    () => ({
      width: Math.min(width * 0.58, 260),
      height: Math.min(height * 0.18, 180),
    }),
    [height, width],
  );

  return (
    <View style={styles.container}>
      <ImageBackground
        source={splashBackground}
        resizeMode="cover"
        imageStyle={styles.backgroundImage}
        style={styles.background}>
        <View style={styles.overlay} />

        <View style={styles.logoWrapper}>
          <Image
            source={splashLogo}
            resizeMode="contain"
            fadeDuration={0}
            style={[styles.logo, logoSize]}
          />
        </View>
      </ImageBackground>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#120B2D',
  },
  background: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  backgroundImage: {
    width: '100%',
    height: '100%',
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(9, 6, 23, 0.08)',
  },
  logoWrapper: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingBottom: 12,
  },
  logo: {
    maxWidth: '100%',
    alignSelf: 'center',
  },
});
