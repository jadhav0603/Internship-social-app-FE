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
    paddingTop: spacing.lg,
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
    overflow: 'hidden',
    zIndex: 10,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 10,
  },
  headerTitle: {
    color: Colors.text.primary,
    fontSize: Fonts.size.lg,
    fontWeight: Fonts.weight.bold,
    textAlign: 'center',
    flex: 1,
    paddingHorizontal: spacing.sm,
  },
  headerIconButton: {
    ...Glass.iconButton,
  },
  headerSpacer: {
    width: 44,
    height: 44,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  stateWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    gap: spacing.sm,
  },
  stateTitle: {
    color: Colors.text.primary,
    fontSize: Fonts.size.xxl,
    fontWeight: Fonts.weight.bold,
    textAlign: 'center',
  },
  stateText: {
    color: Colors.text.secondary,
    fontSize: Fonts.size.base,
    textAlign: 'center',
    lineHeight: 22,
  },
  sectionBlock: {
    paddingTop: spacing.xl,
  },
});
