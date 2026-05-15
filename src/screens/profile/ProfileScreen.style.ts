import {StyleSheet} from 'react-native';
import {HEADER, POST} from '../../global/constants';
import {Colors, Fonts, Glass, spacing} from '../../theme';

export const profileScreenStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#000000',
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
    paddingTop: 0,
  },
  headerContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 90,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    zIndex: 100,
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
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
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
  popupOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: Colors.overlay.dark,
  },
  popupBackdrop: {
    ...StyleSheet.absoluteFill,
  },
  popupSheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    backgroundColor: Colors.bg.secondary,
    borderWidth: 1,
    borderColor: Colors.glass.borderBright,
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 24,
    gap: 18,
  },
  popupHandle: {
    alignSelf: 'center',
    width: 44,
    height: 5,
    borderRadius: 999,
    backgroundColor: Colors.glass.borderBright,
  },
  popupHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  popupEyebrow: {
    color: Colors.accent.purpleLight,
    fontSize: Fonts.size.xs,
    fontWeight: Fonts.weight.bold,
    textTransform: 'uppercase',
    letterSpacing: Fonts.tracking.wide,
    marginBottom: 4,
  },
  popupTitle: {
    color: Colors.text.primary,
    fontSize: Fonts.size.xl,
    fontWeight: Fonts.weight.bold,
  },
  popupSubtitle: {
    color: Colors.text.secondary,
    fontSize: Fonts.size.sm,
    lineHeight: 20,
    marginTop: 4,
  },
  popupCloseButton: {
    ...Glass.iconButton,
  },
  popupCloseButtonText: {
    color: Colors.text.secondary,
    fontSize: Fonts.size.sm,
    fontWeight: Fonts.weight.bold,
  },
  popupActionRow: {
    flexDirection: 'row',
    gap: 12,
  },
  popupOptionStack: {
    gap: 12,
  },
  popupActionButton: {
    flex: 1,
    minHeight: 56,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.glass.borderBright,
    backgroundColor: Colors.glass.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  popupOptionButton: {
    minHeight: 56,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.glass.borderBright,
    backgroundColor: Colors.glass.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  popupActionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  popupActionText: {
    color: Colors.text.primary,
    fontSize: Fonts.size.base,
    fontWeight: Fonts.weight.bold,
  },
  popupCancelButton: {
    minHeight: 52,
    borderRadius: 16,
    overflow: 'hidden',
  },
  popupCancelButtonGradient: {
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.glass.border,
  },
  popupCancelText: {
    color: Colors.text.secondary,
    fontSize: Fonts.size.base,
    fontWeight: Fonts.weight.bold,
  },
});

