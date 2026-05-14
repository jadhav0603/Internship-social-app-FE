import React from 'react';
import {ActivityIndicator, Image, Pressable, Text, View} from 'react-native';
import {BlurView} from '@react-native-community/blur';
import LinearGradient from 'react-native-linear-gradient';
import Svg, {Path} from 'react-native-svg';
import {useTheme} from '../../context/ThemeContext';
import {Colors} from '../../theme';
import {
  COVER_THEME_PRESETS,
  DEFAULT_PROFILE_COVER_THEME,
  type CoverThemePreset,
  resolveCoverThemePreset,
} from '../../theme/coverThemes';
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
  onPressCoverTheme?: () => void;
  showCoverThemePalette?: boolean;
  onSelectCoverTheme?: (theme: CoverThemePreset) => void;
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

const PaletteIcon: React.FC<{active?: boolean}> = ({active = false}) => (
  <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
    <Path
      d="M12 4C7.58 4 4 7.13 4 11C4 14.18 6.51 16.89 10 17.7V18.5C10 19.88 11.12 21 12.5 21H13C13.83 21 14.5 20.33 14.5 19.5C14.5 18.67 15.17 18 16 18H17C19.76 18 22 15.76 22 13C22 8.03 17.52 4 12 4Z"
      stroke={active ? '#111827' : '#FFFFFF'}
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M8.5 11H8.51M12 8.5H12.01M15.5 11H15.51M10.5 14.5H10.51"
      stroke={active ? '#111827' : '#FFFFFF'}
      strokeWidth="2.4"
      strokeLinecap="round"
    />
  </Svg>
);

export const ProfileHero: React.FC<ProfileHeroProps> = ({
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
  onPressCoverTheme,
  showCoverThemePalette = false,
  onSelectCoverTheme,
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
        {backgroundColor: isCoverImageVisible ? 'rgba(255,255,255,0.32)' : 'transparent'},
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
  const coverHintBadgeStyle = isDarkMode
    ? styles.coverHintBadge
    : [styles.coverHintBadge, {backgroundColor: 'rgba(246,248,252,0.94)', borderColor: 'rgba(11,13,18,0.16)'}];
  const coverHintTextStyle = isDarkMode
    ? styles.coverHintText
    : [styles.coverHintText, {color: '#0B0D12'}];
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
              <Image key={coverImage} source={{uri: coverImage}} style={styles.coverImage} />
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
            <View style={styles.coverHintRow}>
              <View style={coverHintBadgeStyle}>
                <Text style={coverHintTextStyle}>
                </Text>
              </View>
            </View>
          ) : null}

          {canEditCoverImage ? (
            <View pointerEvents="box-none" style={styles.coverActionRow}>
              {canEditCoverTheme && showCoverThemePalette ? (
                <View style={styles.coverThemePaletteRow}>
                  {COVER_THEME_PRESETS.map(theme => {
                    const isActive = theme.id === selectedCoverTheme?.id;

                    return (
                      <Pressable
                        key={theme.id}
                        style={[
                          styles.coverThemeSwatchButton,
                          isActive ? styles.coverThemeSwatchButtonActive : null,
                        ]}
                        onPress={() => onSelectCoverTheme?.(theme)}
                        disabled={isUploadingCover || isSavingCoverTheme}>
                        <LinearGradient
                          colors={[...theme.colors]}
                          start={{x: 0, y: 0}}
                          end={{x: 1, y: 1}}
                          style={styles.coverThemeSwatch}>
                          {isActive ? <View style={styles.coverThemeSwatchInner} /> : null}
                        </LinearGradient>
                      </Pressable>
                    );
                  })}
                </View>
              ) : null}
              {isUploadingCover || isSavingCoverTheme ? (
                <View pointerEvents="none" style={styles.coverEditBadge}>
                  <ActivityIndicator color={Colors.text.primary} size="small" />
                </View>
              ) : (
                <Pressable
                  style={[
                    styles.coverEditBadge,
                    showCoverThemePalette ? styles.coverEditBadgeActive : null,
                  ]}
                  onPress={onPressCoverTheme}
                  disabled={isUploadingCover || isSavingCoverTheme}>
                  {canEditCoverTheme ? (
                    <PaletteIcon active={showCoverThemePalette} />
                  ) : (
                    <EditIcon />
                  )}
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
              <Text style={styles.statValue}>{friendsCount}</Text>
              <Text style={statLabelStyle}>Friends</Text>
            </Pressable>
            <Pressable style={styles.statItem} onPress={onPressSavedCount}>
              <Text style={styles.statValue}>{savedCount}</Text>
              <Text style={statLabelStyle}>Saved</Text>
            </Pressable>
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
