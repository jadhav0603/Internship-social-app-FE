import {StyleSheet} from 'react-native';
import {Colors, Fonts, spacing} from '../../../theme';

export const editProfileInputStyles = StyleSheet.create({
  fieldWrap: {
    marginBottom: spacing.md,
    width: '100%',
  },
  inputShell: {
    minHeight: 96,
    borderRadius: 24,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    backgroundColor: 'rgba(10,12,20,0.42)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  label: {
    color: 'rgba(255,255,255,0.58)',
    fontSize: Fonts.size.lg,
    fontWeight: Fonts.weight.medium,
    marginBottom: spacing.xs + 2,
  },
  input: {
    minHeight: 32,
    paddingHorizontal: 0,
    paddingVertical: 0,
    color: Colors.text.primary,
    backgroundColor: 'transparent',
    fontSize: Fonts.size.xxl,
    fontWeight: Fonts.weight.medium,
  },
  multilineInput: {
    minHeight: 74,
    textAlignVertical: 'top',
    lineHeight: 30,
  },
  helperText: {
    marginTop: spacing.xs,
    color: Colors.text.tertiary,
    fontSize: Fonts.size.xs,
    textAlign: 'right',
  },
});
