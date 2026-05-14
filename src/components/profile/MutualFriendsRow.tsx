import React from 'react';
import {Image, StyleSheet, Text, View, TouchableOpacity} from 'react-native';
import {useTheme} from '../../context/ThemeContext';
import {Colors} from '../../theme/colors';

type MutualUser = {
  id: string;
  displayName: string;
  photoURL: string;
};

export type MutualFriendsRowProps = {
  mutualFriends: MutualUser[];
  totalCount: number;
  onPress?: () => void;
};

const AVATAR_SIZE = 20;
const AVATAR_OVERLAP = 8;
const MAX_AVATARS = 3;

export const MutualFriendsRow: React.FC<MutualFriendsRowProps> = ({
  mutualFriends,
  totalCount,
  onPress,
}) => {
  const {isDarkMode} = useTheme();
  if (totalCount === 0 || mutualFriends.length === 0) {
    return null;
  }

  const displayAvatars = mutualFriends.slice(0, MAX_AVATARS);
  const remaining = totalCount - displayAvatars.length;

  const label =
    totalCount === 1
      ? `${mutualFriends[0]?.displayName || 'A mutual friend'} is a mutual friend`
      : `${mutualFriends[0]?.displayName || 'Someone'} and ${
          totalCount - 1
        } other${totalCount - 1 > 1 ? 's' : ''} are mutual friends`;

  return (
    <TouchableOpacity style={styles.container} activeOpacity={0.7} onPress={onPress}>
      {/* Stacked avatars */}
      <View
        style={[
          styles.avatarsRow,
          {width: AVATAR_SIZE + (displayAvatars.length - 1) * (AVATAR_SIZE - AVATAR_OVERLAP)},
        ]}>
        {displayAvatars.map((user, index) => (
          <View
            key={user.id}
            style={[
              styles.avatarBorder,
              !isDarkMode ? styles.avatarBorderLight : null,
              {
                position: 'absolute',
                left: index * (AVATAR_SIZE - AVATAR_OVERLAP),
                zIndex: MAX_AVATARS - index,
              },
            ]}>
            {user.photoURL ? (
              <Image
                source={{uri: user.photoURL}}
                style={styles.avatar}
              />
            ) : (
              <View style={[styles.avatar, styles.avatarFallback]}>
                <Text style={styles.avatarFallbackText}>
                  {(user.displayName || 'U').charAt(0).toUpperCase()}
                </Text>
              </View>
            )}
          </View>
        ))}
      </View>

      {/* Label */}
      <Text style={[styles.label, !isDarkMode ? styles.labelLight : null]} numberOfLines={2}>
        {label}
      </Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 4,
  },
  avatarsRow: {
    height: AVATAR_SIZE + 4,
    position: 'relative',
    flexShrink: 0,
  },
  avatarBorder: {
    width: AVATAR_SIZE + 4,
    height: AVATAR_SIZE + 4,
    borderRadius: (AVATAR_SIZE + 4) / 2,
    borderWidth: 2,
    borderColor: '#1C1C26',
    backgroundColor: '#1C1C26',
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarBorderLight: {
    borderColor: 'rgba(11,13,18,0.12)',
    backgroundColor: 'rgba(255,255,255,0.96)',
  },
  avatar: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
  },
  avatarFallback: {
    backgroundColor: Colors.accent.purple + '55',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarFallbackText: {
    color: Colors.text.primary,
    fontSize: 9,
    fontWeight: '700',
  },
  label: {
    flex: 1,
    fontSize: 12,
    color: Colors.text.secondary,
    lineHeight: 16,
  },
  labelLight: {
    color: 'rgba(11,13,18,0.72)',
  },
});
