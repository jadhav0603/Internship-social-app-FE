import LinearGradient from 'react-native-linear-gradient';
import {BlurView} from '@react-native-community/blur';
import React from 'react';
import {ActivityIndicator, Image, Pressable, Text, View} from 'react-native';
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
  isUploadingPhoto?: boolean;
  isAvatarInteractive?: boolean;
  primaryActionLabel?: string;
  secondaryActionLabel?: string;
  onToggleEditor: () => void;
  onShareProfile: () => void;
  onAddFriend: () => void;
  onPressAvatar: () => void;
};

export const ProfileHero: React.FC<ProfileHeroProps> = ({
  displayName,
  bio,
  profileImage,
  avatarLetter,
  postsCount,
  friendsCount,
  savedCount,
  isUploadingPhoto = false,
  isAvatarInteractive = true,
  primaryActionLabel = 'Edit profile',
  secondaryActionLabel = 'Share profile',
  onToggleEditor,
  onShareProfile,
  onAddFriend,
  onPressAvatar,
}) => {
  return (
    <View style={styles.heroSection}>
      <Pressable
        style={styles.avatarShell}
        onPress={onPressAvatar}
        disabled={isUploadingPhoto || !isAvatarInteractive}>
        <LinearGradient
          colors={[Colors.accent.pink, Colors.accent.purple, Colors.accent.orange]}
          start={{x: 0, y: 0}}
          end={{x: 1, y: 1}}
          style={styles.avatarGradient}>
          <View style={styles.avatarInnerShell}>
            {profileImage ? (
              <Image source={{uri: profileImage}} style={styles.avatarImage} />
            ) : (
              <View style={styles.avatarFallback}>
                <Text style={styles.avatarFallbackText}>{avatarLetter}</Text>
              </View>
            )}
          </View>
        </LinearGradient>
        {isUploadingPhoto ? (
          <View style={styles.avatarLoading}>
            <ActivityIndicator color={Colors.text.primary} size="small" />
          </View>
        ) : null}
      </Pressable>

      <LinearGradient
        colors={['rgba(255,255,255,0.10)', 'rgba(255,255,255,0.03)']}
        start={{x: 0, y: 0}}
        end={{x: 1, y: 1}}
        style={styles.heroCard}>
        <BlurView
          style={styles.blurFill}
          blurType="dark"
          blurAmount={18}
          reducedTransparencyFallbackColor="#14141B"
        />

        <View style={styles.heroHeader}>
          <View style={styles.identityBlock}>
            <Text style={styles.profileName}>{displayName}</Text>
            <Text style={styles.profileMeta}>Creator profile</Text>
          </View>
        </View>

        <Text style={styles.profileBio}>{bio}</Text>

        <View style={styles.statsStrip}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{postsCount}</Text>
            <Text style={styles.statLabel}>Posts</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{friendsCount}</Text>
            <Text style={styles.statLabel}>Friends</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{savedCount}</Text>
            <Text style={styles.statLabel}>Saved</Text>
          </View>
        </View>

        <View style={styles.actionRow}>
          <Pressable style={styles.primaryActionSolid} onPress={onToggleEditor}>
            <Text style={styles.primaryActionSolidText}>{primaryActionLabel}</Text>
          </Pressable>
          <Pressable style={styles.primaryActionGhost} onPress={onShareProfile}>
            <Text style={styles.primaryActionGhostText}>{secondaryActionLabel}</Text>
          </Pressable>
          <Pressable style={styles.secondaryAction} onPress={onAddFriend}>
            <AddFriendIcon />
          </Pressable>
        </View>
      </LinearGradient>
    </View>
  );
};
