// ─────────────────────────────────────────────
//  GlassCard — Reusable glassmorphism container
// ─────────────────────────────────────────────
import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { BlurView } from '@react-native-community/blur';
import LinearGradient from 'react-native-linear-gradient';
import { Shadows } from '../../theme/shadows';

interface GlassCardProps {
  children: React.ReactNode;
  style?:   ViewStyle;
  radius?:  number;
  gradient?: boolean;
}

export const GlassCard: React.FC<GlassCardProps> = ({
  children, style, radius = 24, gradient = true,
}) => {
  return (
    <View style={[styles.container, { borderRadius: radius }, Shadows.card, style]}>
      {/* ── True Glass Blur ── */}
      <BlurView
        style={StyleSheet.absoluteFill}
        blurType="dark"
        blurAmount={20}
        reducedTransparencyFallbackColor="#12121A"
      />
      
      {gradient && (
        <LinearGradient
          colors={['rgba(255,255,255,0.08)', 'rgba(255,255,255,0.02)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[StyleSheet.absoluteFill, { borderRadius: radius }]}
        />
      )}
      
      {/* Top Sheen */}
      <View style={[styles.sheen, { borderRadius: radius }]} pointerEvents="none" />
      
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    overflow: 'hidden',
    backgroundColor: 'transparent',
  },
  sheen: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
});
