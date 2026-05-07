import {StyleSheet} from 'react-native';
import {Colors, Fonts, spacing} from '../../../theme';

export const editProfileFormStyles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
  avatarButton: {
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  avatarHint: {
    marginTop: spacing.md,
    color: Colors.accent.purpleLight,
    fontSize: Fonts.size.base,
    fontWeight: Fonts.weight.semibold,
    textAlign: 'center',
  },
  formFields: {
    width: '100%',
    maxWidth: 420,
  },
});
