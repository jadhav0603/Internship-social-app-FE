import {StyleSheet} from 'react-native';
import {Colors, Fonts, spacing} from '../../../theme';

export const editProfileInputStyles = StyleSheet.create({
  fieldWrap: {
    marginBottom: spacing.lg,
    width: '100%',
  },
  inputShell: {
    minHeight: 108,
    borderRadius: 22,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
    backgroundColor: 'rgba(9,11,20,0.70)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
  },
  inputShellLight: {
    backgroundColor: '#FFFFFF',
    borderColor: 'rgba(11,13,18,0.14)',
  },
  label: {
    color: 'rgba(255,255,255,0.52)',
    fontSize: Fonts.size.lg,
    fontWeight: Fonts.weight.medium,
    marginBottom: spacing.sm,
  },
  labelLight: {
    color: 'rgba(11,13,18,0.70)',
  },
  input: {
    minHeight: 32,
    paddingHorizontal: 0,
    paddingVertical: 0,
    color: Colors.text.primary,
    backgroundColor: 'transparent',
    fontSize: Fonts.size.xxxl,
    fontWeight: Fonts.weight.medium,
  },
  inputLight: {
    color: '#0B0D12',
  },
  multilineInput: {
    minHeight: 84,
    textAlignVertical: 'top',
    lineHeight: 32,
  },
  helperText: {
    marginTop: spacing.xs,
    color: Colors.text.tertiary,
    fontSize: Fonts.size.xs,
    textAlign: 'right',
  },
  helperTextLight: {
    color: 'rgba(11,13,18,0.58)',
  },
});
