import {StyleSheet} from 'react-native';

import {NAV} from '../../global/constants';
import {colors, spacing} from '../../theme';

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  
  },
  headerShell: {
    position: 'relative',
    zIndex: 2,
  },
  headerBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(7, 11, 23, 0.92)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
  },
  listContent: {
    paddingTop: spacing.sm,
    paddingBottom: NAV.height + NAV.bottomOffset + spacing.lg,
  },
  footerCard: {
    marginHorizontal: spacing.md,
    marginBottom: spacing.xl,
    marginTop: spacing.sm,
    borderRadius: 20,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  footerText: {
    color: colors.textSecondary,
    fontSize: 14,
    textAlign: 'center',
  },
  footerAction: {
    color: colors.accentStrong,
    fontSize: 13,
    fontWeight: '700',
  },
  footerSpacer: {
    height: spacing.lg,
  },
  footerInset: {
    height: spacing.xl,
  },
});

export default styles;
