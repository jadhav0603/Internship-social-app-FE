import {StyleSheet} from 'react-native';
import {Colors, Fonts, spacing} from '../../../theme';

export const editProfileFormStyles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
  avatarButton: {
    alignItems: 'center',
    marginBottom: spacing.xxl,
  },
  avatarGradient: {
    width: 122,
    height: 122,
    borderRadius: 61,
    padding: 3,
  },
  avatarInnerShell: {
    flex: 1,
    borderRadius: 58,
    backgroundColor: Colors.bg.primary,
    padding: 3,
  },
  avatarImage: {
    width: '100%',
    height: '100%',
    borderRadius: 55,
  },
  avatarFallback: {
    flex: 1,
    borderRadius: 55,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.bg.secondary,
  },
  avatarFallbackText: {
    color: Colors.text.primary,
    fontSize: Fonts.size.xxxl,
    fontWeight: Fonts.weight.extrabold,
  },
  avatarHint: {
    marginTop: spacing.md,
    color: Colors.accent.purpleLight,
    fontSize: Fonts.size.xl,
    fontWeight: Fonts.weight.semibold,
    textAlign: 'center',
  },
  formFields: {
    width: '100%',
    maxWidth: 420,
  },
});
