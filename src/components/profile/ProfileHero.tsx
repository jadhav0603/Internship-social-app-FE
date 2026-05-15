import React, {memo} from 'react';
import {ActivityIndicator, Image, Pressable, Text, View} from 'react-native';
import {BlurView} from '@react-native-community/blur';
import LinearGradient from 'react-native-linear-gradient';
import Svg, {Path} from 'react-native-svg';
import {useTheme} from '../../context/ThemeContext';
import {Colors} from '../../theme';
import {
  DEFAULT_PROFILE_COVER_THEME,
  resolveCoverThemePreset,
} from '../../theme/coverThemes';
import {
  BookmarkOutlineIcon,
  EditPencilIcon,
  FriendsGroupIcon,
} from './ProfileIcons';
import {profileHeroStyles as styles} from './ProfileHero.style';
import {MutualFriendsRow, type MutualFriendsRowProps} from './MutualFriendsRow';

type ProfileHeroProps = {
  displayName: string;
  profileMeta?: string;
  bio: string;
  profileImage: string;
  coverImage?: string;
  coverThemeId?: string;
  avatarLetter: string;
  postsCount: number;
  friendsCount: number;
  savedCount: number;
  isUploadingPhoto?: boolean;
  isAvatarInteractive?: boolean;
  isUploadingCover?: boolean;
  isSavingCoverTheme?: boolean;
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
  canEditCoverTheme?: boolean;
  onPrimaryAction?: () => void;
  onSecondaryAction?: () => void;
  onTertiaryAction?: () => void;
  onPressHero?: () => void;
  onPressCoverEdit?: () => void;
  onPressFriendsCount?: () => void;
  onPressSavedCount?: () => void;
  mutualFriendsData?: Omit<MutualFriendsRowProps, 'onPress'>;
  onPressMutualFriends?: () => void;
};

const EditIcon: React.FC = () => (
  <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
    <Path
      d="M4 20H8L18.5 9.5C19.33 8.67 19.33 7.33 18.5 6.5C17.67 5.67 16.33 5.67 15.5 6.5L5 17V20Z"
      stroke={Colors.text.primary}
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M13.5 8.5L16.5 11.5"
      stroke={Colors.text.primary}
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const ProfileHeroComponent: React.FC<ProfileHeroProps> = ({
  displayName,
  profileMeta = 'Creator profile',
  bio,
  profileImage,
  coverImage = '',
  coverThemeId,
  avatarLetter,
  postsCount,
  friendsCount,
  savedCount,
  isUploadingPhoto = false,
  isAvatarInteractive = true,
  isUploadingCover = false,
  isSavingCoverTheme = false,
  primaryActionLabel = 'Edit profile',
  secondaryActionLabel = 'Share profile',
  isPrimaryActionDisabled = false,
  isPrimaryActionLoading = false,
  onPressPrimaryAction,
  onPressSecondaryAction,
  onPressAvatar,
  canEditProfilePhoto = true,
  canEditCoverImage = true,
  canEditCoverTheme = true,
  onPressHero,
  onPressCoverEdit,
  onPressFriendsCount,
  onPressSavedCount,
  mutualFriendsData,
  onPressMutualFriends,
}) => {
  const {isDarkMode} = useTheme();
  const selectedCoverTheme = resolveCoverThemePreset(coverThemeId);
  const activeCoverTheme = selectedCoverTheme || DEFAULT_PROFILE_COVER_THEME;
  const isCoverImageVisible = Boolean(coverImage);
  const heroCardGradient = isDarkMode
    ? (['rgba(255,255,255,0.10)', 'rgba(255,255,255,0.03)'] as const)
    : (['rgba(255,255,255,0.96)', 'rgba(248,250,255,0.90)'] as const);
  const coverTintStyle = isDarkMode
    ? styles.coverTint
    : [
        styles.coverTint,
        {
          backgroundColor: isCoverImageVisible
            ? 'rgba(255,255,255,0.32)'
            : 'transparent',
        },
      ];
  const heroCardStyle = isDarkMode
    ? styles.heroCard
    : [
        styles.heroCard,
        {
          backgroundColor: '#FFFFFF',
          borderColor: 'rgba(11,13,18,0.12)',
          shadowColor: 'rgba(11,13,18,0.16)',
          shadowOpacity: 0.1,
        },
      ];
  const identityBlockStyle = isDarkMode
    ? styles.identityBlock
    : [
        styles.identityBlock,
        {
          backgroundColor: '#FFFFFF',
          borderWidth: 1,
          borderColor: 'rgba(11,13,18,0.10)',
          borderRadius: 14,
          paddingHorizontal: 12,
          paddingVertical: 7,
        },
      ];
  const primaryActionSolidTextStyle = isDarkMode
    ? styles.primaryActionSolidText
    : [styles.primaryActionSolidText, {color: '#FFFFFF'}];
  const primaryActionSolidStyle = isDarkMode
    ? styles.primaryActionSolid
    : [
        styles.primaryActionSolid,
        {
          backgroundColor: '#0F1118',
          borderWidth: 1,
          borderColor: 'rgba(11,13,18,0.22)',
        },
      ];
  const primaryActionGhostStyle = isDarkMode
    ? styles.primaryActionGhost
    : [
        styles.primaryActionGhost,
        {
          backgroundColor: '#FFFFFF',
          borderColor: 'rgba(11,13,18,0.18)',
        },
      ];
  const primaryActionGhostTextStyle = isDarkMode
    ? styles.primaryActionGhostText
    : [styles.primaryActionGhostText, {color: '#0B0D12'}];
  const profileMetaStyle = isDarkMode
    ? styles.profileMeta
    : [styles.profileMeta, {color: 'rgba(11,13,18,0.72)'}];
  const profileBioStyle = isDarkMode
    ? styles.profileBio
    : [styles.profileBio, {color: 'rgba(11,13,18,0.64)'}];
  const statLabelStyle = isDarkMode
    ? styles.statLabel
    : [styles.statLabel, {color: 'rgba(11,13,18,0.66)'}];
  const statIconColor = isDarkMode
    ? Colors.text.secondary
    : 'rgba(11,13,18,0.66)';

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

        {canEditProfilePhoto && !isUploadingPhoto ? (
          <View pointerEvents="none" style={styles.avatarEditBadge}>
            <EditIcon />
          </View>
        ) : null}
      </Pressable>

      <View style={styles.heroCardShell}>
        <View style={styles.coverMediaContainer}>
          {isCoverImageVisible ? (
            <>
              <Image source={{uri: coverImage}} style={styles.coverImage} />
              <View style={coverTintStyle} />
              <View pointerEvents="none" style={styles.coverGlassOverlay} />
            </>
          ) : (
            <LinearGradient
              colors={[...activeCoverTheme.colors]}
              start={{x: 0, y: 0}}
              end={{x: 1, y: 1}}
              style={styles.coverGradient}
            />
          )}

          {canEditCoverImage ? (
            <View pointerEvents="box-none" style={styles.coverActionRow}>
              {isUploadingCover || isSavingCoverTheme ? (
                <View pointerEvents="none" style={styles.coverEditBadge}>
                  <ActivityIndicator color={Colors.text.primary} size="small" />
                </View>
              ) : (
                <Pressable
                  style={styles.coverEditBadge}
                  onPress={onPressCoverEdit}
                  disabled={isUploadingCover || isSavingCoverTheme}>
                  <EditPencilIcon
                    size={15}
                    color={canEditCoverTheme ? '#FFFFFF' : Colors.text.primary}
                  />
                </Pressable>
              )}
            </View>
          ) : null}

          {canEditCoverImage ? (
            <Pressable
              style={styles.coverTapZone}
              onPress={onPressHero}
              disabled={isUploadingCover || isSavingCoverTheme || !canEditCoverImage}
            />
          ) : null}
        </View>

        <LinearGradient
          colors={heroCardGradient as unknown as string[]}
          start={{x: 0, y: 0}}
          end={{x: 1, y: 1}}
          style={heroCardStyle}>
          <BlurView
            style={styles.blurFill}
            blurType={isDarkMode ? 'dark' : 'light'}
            blurAmount={18}
            reducedTransparencyFallbackColor={isDarkMode ? '#14141B' : '#FFFFFF'}
          />

          <View style={styles.heroHeader}>
            <View style={identityBlockStyle}>
              <Text style={styles.profileName}>{displayName}</Text>
              <Text style={profileMetaStyle}>{profileMeta}</Text>
            </View>
          </View>

          <Text style={profileBioStyle}>{bio}</Text>

          <View style={styles.statsStrip}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{postsCount}</Text>
              <Text style={statLabelStyle}>Posts</Text>
            </View>
            <Pressable style={styles.statItem} onPress={onPressFriendsCount}>
              <View style={styles.statValueRow}>
                <FriendsGroupIcon size={12} color={statIconColor} />
                <Text style={styles.statValue}>{friendsCount}</Text>
              </View>
              <View style={styles.statLabelRow}>
                <Text style={statLabelStyle}>Friends</Text>
              </View>
            </Pressable>
            <Pressable style={styles.statItem} onPress={onPressSavedCount}>
              <View style={styles.statValueRow}>
                <BookmarkOutlineIcon size={12} color={statIconColor} />
                <Text style={styles.statValue}>{savedCount}</Text>
              </View>
              <View style={styles.statLabelRow}>
                <Text style={statLabelStyle}>Saved</Text>
              </View>
            </Pressable>
          </View>

          {mutualFriendsData?.totalCount ? (
            <View style={styles.mutualFriendsWrap}>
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
                primaryActionSolidStyle,
                isPrimaryActionDisabled || isPrimaryActionLoading
                  ? styles.primaryActionDisabled
                  : null,
              ]}
              disabled={isPrimaryActionDisabled || isPrimaryActionLoading}
              onPress={onPressPrimaryAction}>
              {isPrimaryActionLoading ? (
                <ActivityIndicator color={Colors.bg.primary} size="small" />
              ) : (
                <Text style={primaryActionSolidTextStyle}>{primaryActionLabel}</Text>
              )}
            </Pressable>

            <Pressable style={primaryActionGhostStyle} onPress={onPressSecondaryAction}>
              <Text style={primaryActionGhostTextStyle}>{secondaryActionLabel}</Text>
            </Pressable>
          </View>
        </LinearGradient>
      </View>
    </View>
  );
};

export const ProfileHero = memo(ProfileHeroComponent);
