import {useMemo} from 'react';
import {StyleSheet} from 'react-native';
import {useTheme} from '../context/ThemeContext';
import {Colors, Fonts} from '../theme';

const darkPalette = {
  rootBg: Colors.bg.secondary,
  surface: Colors.bg.tertiary,
  surfaceAlt: Colors.bg.elevated,
  border: Colors.bg.elevated,
  textPrimary: Colors.text.primary,
  textSecondary: Colors.text.secondary,
  textTertiary: Colors.text.tertiary,
  destructiveBg: '#2A171D',
  destructiveBorder: '#5A2833',
  backdrop: 'rgba(0,0,0,0.55)',
  actionText: Colors.text.primary,
};

const lightPalette = {
  rootBg: '#F2F3F7',
  surface: '#FAFBFF',
  surfaceAlt: '#E8E9F0',
  border: '#D5D8E3',
  textPrimary: '#0B0D12',
  textSecondary: 'rgba(11,13,18,0.68)',
  textTertiary: 'rgba(11,13,18,0.5)',
  destructiveBg: '#FFE9EE',
  destructiveBorder: '#F7C7D3',
  backdrop: 'rgba(0,0,0,0.25)',
  actionText: '#101214',
};

const createSettingsStyles = (isDarkMode: boolean) => {
  const palette = isDarkMode ? darkPalette : lightPalette;

  return StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: palette.rootBg,
    },
    container: {
      paddingHorizontal: 18,
      paddingBottom: 26,
      alignItems: 'stretch',
    },
    sectionWrap: {
      marginTop: 20,
      width: '100%',
      alignSelf: 'stretch',
    },
    sectionTitle: {
      color: palette.textSecondary,
      fontSize: Fonts.size.sm,
      fontWeight: Fonts.weight.semibold,
      letterSpacing: 0.8,
      marginBottom: 10,
      textTransform: 'uppercase',
    },
    cardShell: {
      width: '100%',
      alignSelf: 'stretch',
      borderRadius: 16,
      borderWidth: 1,
      borderColor: palette.border,
      overflow: 'hidden',
      backgroundColor: palette.surface,
    },
    cardContent: {
      backgroundColor: palette.surface,
    },
    optionRow: {
      minHeight: 66,
      paddingHorizontal: 14,
      paddingVertical: 12,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    optionIconWrap: {
      width: 34,
      height: 34,
      borderRadius: 10,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: palette.surfaceAlt,
      borderWidth: 1,
      borderColor: palette.border,
    },
    optionContent: {
      flex: 1,
    },
    optionTitle: {
      color: palette.textPrimary,
      fontSize: Fonts.size.md,
      fontWeight: Fonts.weight.semibold,
      letterSpacing: 0.2,
    },
    optionSubtitle: {
      marginTop: 3,
      color: palette.textTertiary,
      fontSize: Fonts.size.sm,
      lineHeight: 17,
    },
    rowDivider: {
      marginLeft: 60,
      height: 1,
      backgroundColor: palette.border,
    },
    headerWrap: {
      paddingHorizontal: 16,
      paddingBottom: 12,
      borderBottomWidth: 0,
    },
    headerShell: {
      borderRadius: 18,
      overflow: 'hidden',
      borderWidth: 1,
      borderColor: palette.border,
      backgroundColor: palette.surface,
    },
    headerContent: {
      paddingHorizontal: 14,
      paddingTop: 10,
      paddingBottom: 12,
    },
    headerTopRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      minHeight: 44,
    },
    headerLeftGroup: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      flex: 1,
    },
    backButton: {
      width: 34,
      height: 34,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: palette.surfaceAlt,
      borderWidth: 1,
      borderColor: palette.border,
    },
    headerSpacer: {
      width: 34,
      height: 34,
    },
    headerTitle: {
      color: palette.textPrimary,
      fontSize: Fonts.size.xxl,
      fontWeight: Fonts.weight.bold,
      letterSpacing: 0.3,
    },
    headerTitleInline: {
      color: palette.textPrimary,
      fontSize: Fonts.size.xxl,
      fontWeight: Fonts.weight.bold,
      letterSpacing: 0.3,
    },
    headerSubtitle: {
      marginTop: 6,
      color: palette.textSecondary,
      fontSize: Fonts.size.sm,
    },
    formWrap: {
      paddingHorizontal: 16,
      paddingTop: 18,
      gap: 12,
    },
    inputLabel: {
      color: palette.textSecondary,
      fontSize: Fonts.size.sm,
      fontWeight: Fonts.weight.medium,
      marginBottom: 6,
    },
    textInput: {
      minHeight: 48,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: palette.border,
      backgroundColor: palette.surface,
      color: palette.textPrimary,
      paddingHorizontal: 12,
      fontSize: Fonts.size.md,
    },
    textInputMulti: {
      minHeight: 96,
      paddingTop: 10,
      textAlignVertical: 'top',
    },
    actionButton: {
      marginTop: 18,
      height: 48,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: Colors.accent.purple,
      borderWidth: 1,
      borderColor: Colors.accent.purpleLight,
    },
    actionButtonText: {
      color: palette.actionText,
      fontSize: Fonts.size.md,
      fontWeight: Fonts.weight.bold,
      letterSpacing: 0.4,
    },
    logoutButton: {
      marginTop: 22,
      height: 48,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: palette.destructiveBg,
      borderWidth: 1,
      borderColor: palette.destructiveBorder,
    },
    logoutButtonDisabled: {
      opacity: 0.7,
    },
    logoutButtonText: {
      color: Colors.like,
      fontSize: Fonts.size.md,
      fontWeight: Fonts.weight.bold,
      letterSpacing: 0.4,
    },
    popupBackdrop: {
      flex: 1,
      backgroundColor: palette.backdrop,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 24,
    },
    popupCard: {
      width: '100%',
      maxWidth: 360,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: palette.border,
      backgroundColor: palette.surface,
      paddingHorizontal: 18,
      paddingTop: 18,
      paddingBottom: 14,
    },
    popupTitle: {
      color: palette.textPrimary,
      fontSize: Fonts.size.xl,
      fontWeight: Fonts.weight.bold,
    },
    popupMessage: {
      marginTop: 8,
      color: palette.textSecondary,
      fontSize: Fonts.size.md,
      lineHeight: 22,
    },
    popupButtonsRow: {
      marginTop: 18,
      flexDirection: 'row',
      gap: 10,
    },
    popupButton: {
      flex: 1,
      height: 42,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
    },
    popupCancelButton: {
      backgroundColor: palette.surfaceAlt,
      borderColor: palette.border,
    },
    popupLogoutButton: {
      backgroundColor: palette.destructiveBg,
      borderColor: palette.destructiveBorder,
    },
    popupCancelText: {
      color: palette.textPrimary,
      fontSize: Fonts.size.md,
      fontWeight: Fonts.weight.semibold,
    },
    popupLogoutText: {
      color: Colors.like,
      fontSize: Fonts.size.md,
      fontWeight: Fonts.weight.bold,
    },
    statusText: {
      marginTop: 10,
      fontSize: Fonts.size.sm,
      color: palette.textSecondary,
    },
    statusError: {
      color: Colors.error,
    },
    profileRoot: {
      flex: 1,
      backgroundColor: palette.rootBg,
    },
    profileHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 18,
      paddingBottom: 14,
    },
    profileTitle: {
      color: palette.textPrimary,
      fontSize: Fonts.size.xxxl,
      fontWeight: Fonts.weight.extrabold,
    },
    iconButton: {
      width: 40,
      height: 40,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: palette.surfaceAlt,
      borderWidth: 1,
      borderColor: palette.border,
    },
    profileBody: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 24,
    },
    profileSubtext: {
      marginTop: 10,
      textAlign: 'center',
      color: palette.textSecondary,
      fontSize: Fonts.size.base,
      lineHeight: 21,
    },
  });
};

export type SettingsStyles = ReturnType<typeof createSettingsStyles>;

export const useSettingsStyles = (): SettingsStyles => {
  const {isDarkMode} = useTheme();
  return useMemo(() => createSettingsStyles(isDarkMode), [isDarkMode]);
};

export const settingsStyles = createSettingsStyles(true);
