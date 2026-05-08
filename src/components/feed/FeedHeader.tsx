// ─────────────────────────────────────────────
//  FeedHeader — "Community" title + icon buttons
// ─────────────────────────────────────────────
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { BlurView } from '@react-native-community/blur';
import Svg, { Path } from 'react-native-svg';
import { Colors }  from '../../theme/colors';
import { Fonts }   from '../../theme/fonts';
import { Glass }   from '../../theme/glass';
import { HEADER }  from '../../global/constants';
import { useChatStore } from '../../store/chatStore';

const HeartOutlineIcon = () => (
  <Svg width={19} height={19} viewBox="0 0 24 24" fill="none">
    <Path
      d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"
      stroke={Colors.text.primary}
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const SendIcon = () => (
  <Svg width={19} height={19} viewBox="0 0 24 24" fill="none">
    <Path
      d="M22 2L11 13"
      stroke={Colors.text.primary}
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M22 2L15 22l-4-9-9-4 20-7z"
      stroke={Colors.text.primary}
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

type FeedHeaderProps = {
  onHeartPress?: () => void;
  onSendPress?: () => void;
};

const NotificationBadge = ({count}: {count: number}) => {
  if (count <= 0) return null;
  return (
    <View style={styles.badge}>
      <Text style={styles.badgeText}>{count > 99 ? '99+' : count}</Text>
    </View>
  );
};

export const FeedHeader: React.FC<FeedHeaderProps> = ({onHeartPress, onSendPress}) => {
  const { totalUnread } = useChatStore();

  return (
    <View style={styles.container}>
      <BlurView
        style={StyleSheet.absoluteFill}
        blurType="dark"
        blurAmount={15}
        reducedTransparencyFallbackColor="#0D0D0F"
      />
      {/* Community title */}
      <Text style={styles.title}>Community</Text>

      {/* Icon buttons */}
      <View style={styles.actions}>
        <TouchableOpacity
          style={styles.iconBtn}
          activeOpacity={0.7}
          accessibilityLabel="Show sign out"
          accessibilityRole="button"
          hitSlop={6}
          onPress={onHeartPress}>
          <HeartOutlineIcon />
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.iconBtn}
          activeOpacity={0.7}
          accessibilityLabel="Open messenger"
          accessibilityRole="button"
          hitSlop={6}
          onPress={onSendPress}>
          <SendIcon />
          <NotificationBadge count={totalUnread} />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    height:            HEADER.height,
    flexDirection:     'row',
    alignItems:        'center',
    justifyContent:    'space-between',
    paddingHorizontal: 18,
    borderBottomWidth: 0.5,
    borderBottomColor: 'rgba(255,255,255,0.08)',
    overflow: 'hidden',
  },

  title: {
    color:         Colors.text.primary,
    fontSize:      Fonts.size.xxl,
    fontWeight:    Fonts.weight.bold,
    letterSpacing: -0.5,
  },

  actions: {
    flexDirection: 'row',
    gap:           10,
  },

  iconBtn: {
    ...Glass.iconButton,
    position: 'relative',
  },

  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: Colors.accent.purple,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#0D0D0F',
    paddingHorizontal: 2,
  },

  badgeText: {
    color: '#000',
    fontSize: 9,
    fontWeight: '800',
  },
});
