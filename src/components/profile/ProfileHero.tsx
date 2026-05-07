import LinearGradient from 'react-native-linear-gradient';
import React from 'react';
import {Image, Pressable, Text, View} from 'react-native';
import {AddFriendIcon} from './ProfileIcons';
import {profileHeroStyles as styles} from './ProfileHero.style';
import {Colors} from '../../theme';

type ProfileHeroProps = {
  displayName: string;
  bio: string;
  profileImage: string;
  avatarLetter: string;
  postsCount: number;
  friendsCount: number;
  savedCount: number;
  showEditor: boolean;
  onToggleEditor: () => void;
  onShareProfile: () => void;
  onAddFriend: () => void;
};

export const ProfileHero: React.FC<ProfileHeroProps> = ({
  displayName,
  bio,
  profileImage,
  avatarLetter,
  postsCount,
  friendsCount,
  savedCount,
  showEditor,
  onToggleEditor,
  onShareProfile,
  onAddFriend,
}) => {
  return (
    <View style={styles.heroSection}>
      <View style={styles.heroTopSpacer} />

      <View style={styles.heroHeader}>
        <View style={styles.avatarShell}>
          <LinearGradient
            colors={[Colors.accent.purple, Colors.accent.pink, Colors.accent.teal]}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 1}}
            style={styles.avatarGradient}>
            {profileImage ? (
              <Image source={{uri: profileImage}} style={styles.avatarImage} />
            ) : (
              <View style={styles.avatarFallback}>
                <Text style={styles.avatarFallbackText}>{avatarLetter}</Text>
              </View>
            )}
          </LinearGradient>
        </View>

        <View style={styles.identityBlock}>
          <Text style={styles.profileName}>{displayName}</Text>
          <View style={styles.statsStrip}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{postsCount}</Text>
              <Text style={styles.statLabel}>Posts</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{friendsCount}</Text>
              <Text style={styles.statLabel}>Friends</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{savedCount}</Text>
              <Text style={styles.statLabel}>Saved</Text>
            </View>
          </View>
        </View>
      </View>

      <Text style={styles.profileBio}>{bio}</Text>

      <View style={styles.actionRow}>
        <Pressable style={styles.primaryAction} onPress={onToggleEditor}>
          <Text style={styles.primaryActionText}>
            {showEditor ? 'Close editor' : 'Edit profile'}
          </Text>
        </Pressable>
        <Pressable style={styles.primaryAction} onPress={onShareProfile}>
          <Text style={styles.primaryActionText}>Share profile</Text>
        </Pressable>
        <Pressable style={styles.secondaryAction} onPress={onAddFriend}>
          <AddFriendIcon />
        </Pressable>
      </View>
    </View>
  );
};
