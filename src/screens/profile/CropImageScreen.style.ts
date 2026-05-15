import {StyleSheet} from 'react-native';
import {POST} from '../../global/constants';
import {Colors, spacing} from '../../theme';

export const cropImageScreenStyles = StyleSheet.create({
  transparentScreen: {
    flex: 1,
    backgroundColor: 'transparent',
  },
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
  header: {
    paddingHorizontal: POST.cardMarginH,
    paddingBottom: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerButton: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerButtonText: {
    color: Colors.text.primary,
    fontSize: 16,
    fontWeight: '600',
  },
  headerTitle: {
    color: Colors.text.primary,
    fontSize: 18,
    fontWeight: '700',
  },
  headerSpacer: {
    minWidth: 44,
    minHeight: 44,
  },
  content: {
    flex: 1,
    paddingHorizontal: POST.cardMarginH,
    paddingBottom: spacing.xl,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusCard: {
    width: '100%',
    borderRadius: 28,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xxl,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
  },
  cropPreviewFrame: {
    width: 180,
    height: 180,
    borderRadius: 90,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xl,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  cropPreviewFrameCover: {
    width: '100%',
    height: 148,
    borderRadius: 24,
  },
  previewGlow: {
    width: '78%',
    height: '78%',
    borderRadius: 999,
    backgroundColor: 'rgba(203,124,255,0.18)',
  },
  previewGlowCover: {
    width: '86%',
    height: '66%',
    borderRadius: 20,
  },
  title: {
    color: Colors.text.primary,
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  body: {
    color: Colors.text.secondary,
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
  },
  retryButton: {
    marginTop: spacing.xl,
    minHeight: 46,
    paddingHorizontal: spacing.xl,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.accent.purple,
  },
  retryButtonText: {
    color: Colors.text.primary,
    fontSize: 15,
    fontWeight: '700',
  },
});
