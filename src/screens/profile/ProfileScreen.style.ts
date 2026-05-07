import {StyleSheet} from 'react-native';
import {HEADER, POST} from '../../global/constants';
import {Colors, Fonts, Glass, spacing} from '../../theme';

export const profileScreenStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.bg.primary,
  },
  absoluteFill: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  content: {
    paddingHorizontal: POST.cardMarginH,
    paddingTop: spacing.md,
  },
  headerContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: HEADER.height + 28,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    borderBottomWidth: 0.5,
    borderBottomColor: 'rgba(255,255,255,0.08)',
    overflow: 'hidden',
    zIndex: 10,
  },
  headerTitle: {
    color: Colors.text.primary,
    fontSize: Fonts.size.xxl,
    fontWeight: Fonts.weight.bold,
    letterSpacing: -0.5,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 10,
  },
  headerIconButton: {
    ...Glass.iconButton,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  sectionBlock: {
    paddingTop: spacing.lg,
    paddingHorizontal: spacing.sm,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    minHeight: 24,
  },
  refreshText: {
    color: Colors.text.tertiary,
    fontSize: Fonts.size.sm,
    fontWeight: Fonts.weight.medium,
  },
});
