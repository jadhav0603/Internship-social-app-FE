import {StyleSheet} from 'react-native';
import {Colors, Fonts, spacing} from '../../theme';

export const profileTabsStyles = StyleSheet.create({
  tabsRow: {
    flexDirection: 'row',
    width: '100%',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  tabButton: {
    flex: 1,
    minHeight: 56,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: Colors.glass.borderSubtle,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 8},
    shadowOpacity: 0.18,
    shadowRadius: 18,
    elevation: 8,
  },
  tabButtonActive: {
    backgroundColor: 'rgba(123,97,255,0.92)',
    borderColor: Colors.accent.purpleLight,
  },
  tabLabel: {
    color: Colors.text.tertiary,
    fontSize: Fonts.size.xs,
    fontWeight: Fonts.weight.semibold,
    textTransform: 'uppercase',
    letterSpacing: Fonts.tracking.wide,
  },
  tabLabelActive: {
    color: Colors.text.primary,
  },
});
