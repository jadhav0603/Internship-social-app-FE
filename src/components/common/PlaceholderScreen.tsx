// ─────────────────────────────────────────────
//  Placeholder Screen Factory
// ─────────────────────────────────────────────
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors }    from '../../theme/colors';
import { Fonts }     from '../../theme/fonts';

interface PlaceholderProps {
  title:  string;
  emoji?: string;
}

import { BottomNavBar } from '../navigation/BottomNavBar';

export const PlaceholderScreen: React.FC<PlaceholderProps> = ({
  title, emoji = '🚧',
}) => (
  <View style={styles.root}>
    <View style={styles.content}>
      <Text style={styles.emoji}>{emoji}</Text>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.sub}>Coming soon</Text>
    </View>
    <BottomNavBar />
  </View>
);

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.bg.primary,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  emoji: { fontSize: 52 },
  title: {
    color: Colors.text.primary,
    fontSize: Fonts.size.xl,
    fontWeight: Fonts.weight.bold,
  },
  sub: {
    color: Colors.text.tertiary,
    fontSize: Fonts.size.base,
  },
});
