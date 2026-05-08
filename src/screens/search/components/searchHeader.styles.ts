import { StyleSheet } from 'react-native';
import { colors, Shadows, spacing } from '../../../theme';

const styles = StyleSheet.create({
  wrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
    paddingBottom: spacing.md,
    backgroundColor: colors.background,
  },
  backButton: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  backArrowIcon: {
    width: 18,
    height: 18,
  },
  backArrowHead: {
    position: 'absolute',
    left: 2,
    top: 2,
    width: 13,
    height: 13,
    borderLeftWidth: 2.4,
    borderBottomWidth: 2.4,
    borderColor: colors.textPrimary,
    transform: [{rotate: '45deg'}],
  },
  backArrowShaft: {
    display: 'none',
  },
  inputShell: {
    flex: 1,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    justifyContent: 'center',
    paddingLeft: 52,
    paddingRight: spacing.md,
    marginHorizontal: 2,
  },
  inputShellCondensed: {
    paddingRight: 58,
  },
  inputSearchGlyph: {
    position: 'absolute',
    left: 19,
    width: 20,
    height: 20,
  },
  input: {
    color: colors.textPrimary,
    fontSize: 17,
    paddingVertical: 0,
  },
  clearButton: {
    position: 'absolute',
    right: 10,
    top: 12,
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  clearLine: {
    position: 'absolute',
    width: 14,
    height: 2,
    borderRadius: 999,
    backgroundColor: colors.textSecondary,
    transform: [{rotate: '45deg'}],
  },
  clearLineReverse: {
    transform: [{rotate: '-45deg'}],
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.buttonFill,
    borderWidth: 1,
    borderColor: colors.buttonBorder,
    ...Shadows.glow,
  },
});

export default styles;
