import React, {useMemo} from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {useTheme} from '../../context/ThemeContext';
import {Colors} from '../../theme';

type ThemeToggleProps = {
  value: boolean;
  onToggle: () => void;
};

export const ThemeToggle: React.FC<ThemeToggleProps> = ({value, onToggle}) => {
  const {isDarkMode} = useTheme();
  const styles = useMemo(() => {
    const trackBg = isDarkMode ? Colors.bg.tertiary : '#E8E9F0';
    const trackBorder = isDarkMode ? Colors.bg.elevated : '#D5D8E3';
    const thumbBg = isDarkMode ? Colors.text.primary : '#0B0D12';

    return StyleSheet.create({
      track: {
        width: 48,
        height: 28,
        borderRadius: 16,
        backgroundColor: trackBg,
        borderWidth: 1,
        borderColor: trackBorder,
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
        backgroundColor: thumbBg,
        transform: [{translateX: 0}],
      },
      thumbActive: {
        transform: [{translateX: 18}],
      },
    });
  }, [isDarkMode]);

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{checked: value}}
      onPress={onToggle}
      style={[styles.track, value && styles.trackActive]}>
      <View style={[styles.thumb, value && styles.thumbActive]} />
    </Pressable>
  );
};
