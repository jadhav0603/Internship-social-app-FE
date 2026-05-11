// ─────────────────────────────────────────────
//  PostHeader — Avatar + name + location + menu
// ─────────────────────────────────────────────
import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import Svg, { Path, Circle } from 'react-native-svg';
import { Post } from '../../types';
import { Colors } from '../../theme/colors';
import { Fonts } from '../../theme/fonts';

interface PostHeaderProps {
  post: Post;
  onMenuPress: () => void;
  onProfilePress: () => void;
}

const VerifiedBadge = () => (
  <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="12" fill="#7B61FF" />
    <Path
      d="M9 12.5L11 14.5L15 10"
      stroke="#fff"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const DotsIcon = () => (
  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
    <Circle cx="5" cy="12" r="2" fill={Colors.text.secondary} />
    <Circle cx="12" cy="12" r="2" fill={Colors.text.secondary} />
    <Circle cx="19" cy="12" r="2" fill={Colors.text.secondary} />
  </Svg>
);

const LocationPinIcon = () => (
  <Svg width={10} height={10} viewBox="0 0 24 24" fill="none">
    <Path
      d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 110-5 2.5 2.5 0 010 5z"
      fill={Colors.accent.purple}
    />
  </Svg>
);

export const PostHeader: React.FC<PostHeaderProps> = React.memo(
  ({ post, onMenuPress, onProfilePress }) => (
    <View style={styles.container}>
      {/* Profile Area (Avatar + Name) */}
      <TouchableOpacity 
        style={styles.profileArea} 
        onPress={onProfilePress}
        activeOpacity={0.7}
        hitSlop={8}
      >
        <View style={styles.avatarRing}>
          <Image source={{ uri: post.user.avatarUrl }} style={styles.avatar} />
        </View>

        <View style={styles.info}>
          <View style={styles.nameRow}>
            <Text style={styles.username}>{post.user.username}</Text>
            {post.user.isVerified && <VerifiedBadge />}
          </View>
          {post.location ? (
            <View style={styles.locationRow}>
              <LocationPinIcon />
              <Text style={styles.location}>{post.location}</Text>
            </View>
          ) : null}
        </View>
      </TouchableOpacity>

      {/* Three-dot menu */}
      <TouchableOpacity
        style={styles.menuBtn}
        onPress={onMenuPress}
        hitSlop={12}
      >
        <DotsIcon />
      </TouchableOpacity>
    </View>
  ),
);
export const PostHeader: React.FC<PostHeaderProps> = React.memo(({ post, onMenuPress, onPressProfile }) => (
  <View style={styles.container}>
    {/* Avatar */}
    <TouchableOpacity
      style={styles.avatarRing}
      onPress={onPressProfile}
      activeOpacity={0.8}
      disabled={!onPressProfile}>
      <Image source={{ uri: post.user.avatarUrl }} style={styles.avatar} />
    </TouchableOpacity>

    {/* Name + location */}
    <TouchableOpacity
      style={styles.info}
      onPress={onPressProfile}
      activeOpacity={0.8}
      disabled={!onPressProfile}>
      <View style={styles.nameRow}>
        <Text style={styles.username}>{post.user.username}</Text>
        {post.user.isVerified && <VerifiedBadge />}
      </View>
      {post.location ? (
        <View style={styles.locationRow}>
          <LocationPinIcon />
          <Text style={styles.location}>{post.location}</Text>
        </View>
      ) : null}
    </TouchableOpacity>

    {/* Three-dot menu */}
    <TouchableOpacity style={styles.menuBtn} onPress={onMenuPress} hitSlop={12}>
      <DotsIcon />
    </TouchableOpacity>
  </View>
));

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
  },

  profileArea: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    // @ts-ignore
    cursor: 'pointer',
  },

  avatarRing: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: Colors.accent.purple + '80',
    overflow: 'hidden',
    marginRight: 10,
  },

  avatar: {
    width: '100%',
    height: '100%',
  },

  info: {
    flex: 1,
    gap: 3,
  },

  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },

  username: {
    color: Colors.text.primary,
    fontSize: Fonts.size.md,
    fontWeight: Fonts.weight.semibold,
    letterSpacing: -0.2,
  },

  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },

  location: {
    color: Colors.text.tertiary,
    fontSize: Fonts.size.xs,
    fontWeight: Fonts.weight.medium,
  },

  menuBtn: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    // @ts-ignore
    cursor: 'pointer',
  },
});
