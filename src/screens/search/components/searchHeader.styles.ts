import { StyleSheet } from 'react-native';
import { colors, spacing } from '../../../theme';

const styles = StyleSheet.create({
  wrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    backgroundColor: colors.background,
  },
  iconButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  backGlyph: {
    width: 11,
    height: 11,
    borderLeftWidth: 2,
    borderBottomWidth: 2,
    borderColor: colors.textPrimary,
    transform: [{rotate: '45deg'}],
  },
  inputShell: {
    flex: 1,
    height: 50,
    borderRadius: 18,
    backgroundColor: colors.inputFill,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    justifyContent: 'center',
    paddingLeft: spacing.md,
  },
  inputShellCondensed: {
    paddingRight: 46,
  },
  input: {
    color: colors.textPrimary,
    fontSize: 15,
    paddingVertical: 0,
  },
  clearButton: {
    position: 'absolute',
    right: 8,
    top: 8,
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
  searchGlyph: {
    width: 18,
    height: 18,
  },
  searchCircle: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.textPrimary,
  },
  searchHandle: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 7,
    height: 2,
    borderRadius: 999,
    backgroundColor: colors.textPrimary,
    transform: [{rotate: '45deg'}],
  },
});

export default styles;