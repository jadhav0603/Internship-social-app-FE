import React from 'react';
import {StyleSheet, View, ViewStyle} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import {Shadows} from '../../theme/shadows';

interface GlassCardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  radius?: number;
  gradient?: boolean;
}

export const GlassCard: React.FC<GlassCardProps> = ({
  children,
  style,
  radius = 24,
  gradient = true,
}) => {
  return (
    <View style={[styles.container, {borderRadius: radius}, Shadows.card, style]}>
      <View style={[styles.baseSurface, {borderRadius: radius}]} />

      {gradient ? (
        <>
          <LinearGradient
            colors={['rgba(255,255,255,0.12)', 'rgba(255,255,255,0.025)']}
            locations={[0, 1]}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 1}}
            style={[StyleSheet.absoluteFill, {borderRadius: radius}]}
          />
          <LinearGradient
            colors={['rgba(120,108,255,0.11)', 'rgba(255,255,255,0.01)', 'rgba(78,205,196,0.06)']}
            locations={[0, 0.56, 1]}
            start={{x: 0.05, y: 0}}
            end={{x: 1, y: 1}}
            style={[StyleSheet.absoluteFill, {borderRadius: radius}]}
          />
        </>
      ) : null}

      <View style={[styles.topSheen, {borderRadius: radius}]} pointerEvents="none" />
      <View style={[styles.innerGlow, {borderRadius: radius}]} pointerEvents="none" />
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    backgroundColor: 'transparent',
  },
  baseSurface: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(22,22,30,0.72)',
  },
  topSheen: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  innerGlow: {
    ...StyleSheet.absoluteFill,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.04)',
  },
});
