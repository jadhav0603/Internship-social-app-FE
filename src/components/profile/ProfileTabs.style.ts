import {StyleSheet} from 'react-native';
import {Colors, Fonts, spacing} from '../../theme';

export const profileTabsStyles = StyleSheet.create({
  tabsRow: {
    flexDirection: 'row',
    width: '100%',
    borderBottomWidth: 1,
    borderBottomColor: Colors.glass.borderSubtle,
    marginBottom: spacing.base,
  },
  tabButton: {
    flex: 1,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
    marginBottom: -1,
  },
  tabButtonActive: {
    borderBottomColor: Colors.text.primary,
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
