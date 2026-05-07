import {StyleSheet} from 'react-native';
import {Colors, Fonts, spacing} from '../../../theme';

export const editProfileActionsStyles = StyleSheet.create({
  container: {
    marginTop: spacing.lg,
    gap: spacing.md,
    width: '100%',
    maxWidth: 420,
  },
  saveButton: {
    height: 52,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.accent.teal,
    borderWidth: 1,
    borderColor: 'rgba(78,205,196,0.35)',
  },
  saveButtonDisabled: {
    opacity: 0.45,
  },
  saveButtonText: {
    color: Colors.bg.primary,
    fontSize: Fonts.size.base,
    fontWeight: Fonts.weight.bold,
  },
});
