import {BlurView} from '@react-native-community/blur';
import React from 'react';
import {ActivityIndicator, Image, Pressable, Text, View} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import {Colors} from '../../theme';
import {profileHeroStyles as styles} from './ProfileHero.style';
import {MutualFriendsRow, type MutualFriendsRowProps} from './MutualFriendsRow';

type ProfileHeroProps = {
  displayName: string;
  profileMeta?: string;
  bio: string;
  profileImage: string;
  coverImage?: string;
  avatarLetter: string;
  postsCount: number;
  friendsCount: number;
  savedCount: number;
  isUploadingPhoto?: boolean;
  isAvatarInteractive?: boolean;
  isUploadingCover?: boolean;
  primaryActionLabel?: string;
  secondaryActionLabel?: string;
  isPrimaryActionDisabled?: boolean;
  isPrimaryActionLoading?: boolean;
  onPressPrimaryAction: () => void;
  onPressSecondaryAction: () => void;
  onPressAvatar?: () => void;
  showTertiaryAction?: boolean;
  canEditProfilePhoto?: boolean;
  canEditCoverImage?: boolean;
  onPrimaryAction?: () => void;
  onSecondaryAction?: () => void;
  onTertiaryAction?: () => void;
  onPressHero?: () => void;
  onPressFriendsCount?: () => void;
  mutualFriendsData?: Omit<MutualFriendsRowProps, 'onPress'>;
  onPressMutualFriends?: () => void;
};

export const ProfileHero: React.FC<ProfileHeroProps> = ({
  displayName,
  profileMeta = 'Creator profile',
  bio,
  profileImage,
  coverImage = '',
  avatarLetter,
  postsCount,
  friendsCount,
  savedCount,
  isUploadingPhoto = false,
  isAvatarInteractive = true,
  isUploadingCover = false,
  primaryActionLabel = 'Edit profile',
  secondaryActionLabel = 'Share profile',
  isPrimaryActionDisabled = false,
  isPrimaryActionLoading = false,
  onPressPrimaryAction,
  onPressSecondaryAction,
  onPressAvatar,
  canEditProfilePhoto = true,
  canEditCoverImage = true,
  onPressHero,
  onPressFriendsCount,
  mutualFriendsData,
  onPressMutualFriends,
}) => {
  return (
    <View style={styles.heroSection}>
      <Pressable
        style={styles.avatarShell}
        onPress={onPressAvatar}
        disabled={isUploadingPhoto || !canEditProfilePhoto || !isAvatarInteractive}>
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

      <View style={styles.heroCardShell}>
        {coverImage ? <Image source={{uri: coverImage}} style={styles.coverImage} /> : null}
        <View style={styles.coverTint} />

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

          {canEditCoverImage ? (
            <View style={styles.coverHintRow}>
              <View style={styles.coverHintBadge}>
                <Text style={styles.coverHintText}>
                  {isUploadingCover ? 'Updating cover...' : 'Tap the cover to update it'}
                </Text>
              </View>
            </View>
          ) : null}

          <View style={styles.heroHeader}>
            <View style={styles.identityBlock}>
              <Text style={styles.profileName}>{displayName}</Text>
              <Text style={styles.profileMeta}>{profileMeta}</Text>
            </View>
          </View>

          <Text style={styles.profileBio}>{bio}</Text>

          <View style={styles.statsStrip}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{postsCount}</Text>
              <Text style={styles.statLabel}>Posts</Text>
            </View>
            <Pressable style={styles.statItem} onPress={onPressFriendsCount}>
              <Text style={styles.statValue}>{friendsCount}</Text>
              <Text style={styles.statLabel}>Friends</Text>
            </Pressable>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{savedCount}</Text>
              <Text style={styles.statLabel}>Saved</Text>
            </View>
          </View>

          {mutualFriendsData?.totalCount ? (
            <View style={{ marginBottom: 12 }}>
              <MutualFriendsRow
                mutualFriends={mutualFriendsData.mutualFriends}
                totalCount={mutualFriendsData.totalCount}
                onPress={onPressMutualFriends}
              />
            </View>
          ) : null}

          <View style={styles.actionRow}>
            <Pressable
              style={[
                styles.primaryActionSolid,
                isPrimaryActionDisabled || isPrimaryActionLoading
                  ? styles.primaryActionDisabled
                  : null,
              ]}
              disabled={isPrimaryActionDisabled || isPrimaryActionLoading}
              onPress={onPressPrimaryAction}>
              {isPrimaryActionLoading ? (
                <ActivityIndicator color={Colors.bg.primary} size="small" />
              ) : (
                <Text style={styles.primaryActionSolidText}>{primaryActionLabel}</Text>
              )}
            </Pressable>

            <Pressable style={styles.primaryActionGhost} onPress={onPressSecondaryAction}>
              <Text style={styles.primaryActionGhostText}>{secondaryActionLabel}</Text>
            </Pressable>
          </View>
        </LinearGradient>

        {canEditCoverImage ? (
          <Pressable
            style={styles.coverTapZone}
            onPress={onPressHero}
            disabled={isUploadingCover || !canEditCoverImage}
          />
        ) : null}
      </View>
    </View>
  );
};
