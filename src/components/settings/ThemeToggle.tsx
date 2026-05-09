import React from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {Colors} from '../../theme';

type ThemeToggleProps = {
  value: boolean;
  onToggle: () => void;
};

export const ThemeToggle: React.FC<ThemeToggleProps> = ({value, onToggle}) => (
  <Pressable
    accessibilityRole="switch"
    accessibilityState={{checked: value}}
    onPress={onToggle}
    style={[styles.track, value && styles.trackActive]}>
    <View style={[styles.thumb, value && styles.thumbActive]} />
  </Pressable>
);

const styles = StyleSheet.create({
  track: {
    width: 48,
    height: 28,
    borderRadius: 16,
    backgroundColor: Colors.glass.surfaceLight,
    borderWidth: 1,
    borderColor: Colors.glass.border,
    padding: 2,
    justifyContent: 'center',
  },
  trackActive: {
    backgroundColor: Colors.accent.purpleDark,
    borderColor: Colors.accent.purpleLight,
  },
  thumb: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.text.primary,
    transform: [{translateX: 0}],
  },
  thumbActive: {
    transform: [{translateX: 18}],
  },
});
