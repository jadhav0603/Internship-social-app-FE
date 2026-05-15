import {StyleSheet} from 'react-native';
import {Colors, Fonts, Glass, spacing} from '../../theme';

export const coverThemePickerStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: Colors.overlay.dark,
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
  },
  sheet: {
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
  handle: {
    alignSelf: 'center',
    width: 44,
    height: 5,
    borderRadius: 999,
    backgroundColor: Colors.glass.borderBright,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  eyebrow: {
    color: Colors.accent.purpleLight,
    fontSize: Fonts.size.xs,
    fontWeight: Fonts.weight.bold,
    textTransform: 'uppercase',
    letterSpacing: Fonts.tracking.wide,
    marginBottom: 4,
  },
  title: {
    color: Colors.text.primary,
    fontSize: Fonts.size.xl,
    fontWeight: Fonts.weight.bold,
  },
  subtitle: {
    color: Colors.text.secondary,
    fontSize: Fonts.size.sm,
    lineHeight: 20,
    marginTop: 4,
  },
  closeButton: {
    ...Glass.iconButton,
  },
  closeButtonText: {
    color: Colors.text.secondary,
    fontSize: Fonts.size.sm,
    fontWeight: Fonts.weight.bold,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  optionsScroll: {
    maxHeight: 420,
  },
  card: {
    width: '48%',
    minWidth: 0,
    borderRadius: 20,
    padding: 3,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    backgroundColor: Colors.glass.surface,
    marginBottom: 12,
  },
  cardActive: {
    borderColor: 'rgba(255,255,255,0.52)',
    shadowColor: Colors.accent.purple,
    shadowOffset: {width: 0, height: 10},
    shadowOpacity: 0.28,
    shadowRadius: 18,
    elevation: 8,
  },
  cardDisabled: {
    opacity: 0.65,
  },
  preview: {
    height: 88,
    borderRadius: 17,
    padding: 12,
    justifyContent: 'space-between',
  },
  previewTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  previewBadge: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingHorizontal: spacing.xs,
    paddingVertical: 4,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  previewBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: Fonts.weight.bold,
    letterSpacing: Fonts.tracking.normal,
    textTransform: 'uppercase',
  },
  checkWrap: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
  },
  checkWrapActive: {
    backgroundColor: 'rgba(255,255,255,0.96)',
    borderColor: 'rgba(255,255,255,0.98)',
  },
  swatchRow: {
    flexDirection: 'row',
    gap: 6,
  },
  swatch: {
    flex: 1,
    height: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.32)',
  },
});
