import {StyleSheet} from 'react-native';

import {NAV} from '../../../global/constants';
import {colors, spacing} from '../../../theme';

const styles = StyleSheet.create({
  listContent: {
    paddingBottom: NAV.height + NAV.bottomOffset + spacing.xl,
    paddingHorizontal: 0,
    paddingTop: 2,
  },
  tileContainer: {
    flex: 1,
    paddingHorizontal: 0.5,
    paddingVertical: 0.5,
  },
  tilePressable: {
    backgroundColor: '#0A0E16',
    borderRadius: 1,
    overflow: 'hidden',
  },
  mediaFrame: {
    aspectRatio: 1,
    backgroundColor: 'rgba(255,255,255,0.04)',
    width: '100%',
  },
  mediaFill: {
    ...StyleSheet.absoluteFill,
  },
  tileFallback: {
    alignItems: 'flex-start',
    justifyContent: 'flex-end',
    padding: spacing.sm,
  },
  tileFallbackReel: {
    backgroundColor: '#10253B',
  },
  tileFallbackPost: {
    backgroundColor: '#1E2435',
  },
  tileOverlay: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'space-between',
    padding: 6,
  },
  tileTopRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  typePill: {
    borderRadius: 999,
    borderWidth: 0,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  typePillPost: {
    backgroundColor: 'rgba(0, 0, 0, 0.26)',
  },
  typePillReel: {
    backgroundColor: 'rgba(0, 0, 0, 0.26)',
  },
  typePillText: {
    color: '#F8FAFC',
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.2,
    textTransform: 'uppercase',
  },
  playBadge: {
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.28)',
    borderRadius: 999,
    height: 22,
    justifyContent: 'center',
    width: 22,
  },
  playDot: {
    width: 0,
    height: 0,
    borderTopWidth: 4,
    borderBottomWidth: 4,
    borderLeftWidth: 7,
    borderTopColor: 'transparent',
    borderBottomColor: 'transparent',
    borderLeftColor: '#F8FAFC',
    marginLeft: 2,
  },
  tileContent: {
    gap: 2,
  },
  tileTitle: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
    lineHeight: 13,
  },
  tileSubtitle: {
    color: 'rgba(244, 247, 251, 0.82)',
    fontSize: 10,
    fontWeight: '600',
  },
  tileFooterRow: {
    alignItems: 'flex-end',
    flexDirection: 'row',
    justifyContent: 'space-between',
    minHeight: 18,
  },
  statPill: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 4,
  },
  statText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.15,
  },
  tileFallbackLabel: {
    color: 'rgba(255,255,255,0.88)',
    flex: 1,
    fontSize: 9,
    fontWeight: '700',
    marginLeft: spacing.xs,
    textAlign: 'right',
  },
  footerCard: {
    alignItems: 'center',
    backgroundColor: colors.card,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 20,
    borderWidth: 1,
    gap: spacing.xs,
    justifyContent: 'center',
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  footerAction: {
    color: colors.accentStrong,
    fontSize: 13,
    fontWeight: '700',
  },
  footerText: {
    color: colors.textSecondary,
    fontSize: 14,
    textAlign: 'center',
  },
  footerSpacer: {
    height: spacing.lg,
  },
  stateCard: {
    alignItems: 'center',
    backgroundColor: colors.card,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 24,
    borderWidth: 1,
    marginHorizontal: spacing.md,
    marginTop: spacing.xl,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xl,
  },
  stateTitle: {
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  stateText: {
    color: colors.textSecondary,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
  stateButton: {
    backgroundColor: 'rgba(26, 214, 255, 0.16)',
    borderRadius: 999,
    marginTop: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  stateButtonText: {
    color: colors.accentStrong,
    fontSize: 14,
    fontWeight: '700',
  },
  emptyStateLabel: {
    color: 'rgba(26, 214, 255, 0.84)',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.3,
    marginBottom: spacing.sm,
    textTransform: 'uppercase',
  },
  skeletonWrap: {
    paddingBottom: spacing.md,
  },
  skeletonGridRow: {
    flexDirection: 'row',
    gap: 2,
    paddingHorizontal: 2,
  },
  skeletonTile: {
    aspectRatio: 1,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 1,
    flex: 1,
    overflow: 'hidden',
  },
  skeletonShimmer: {
    backgroundColor: 'rgba(255,255,255,0.16)',
    bottom: 0,
    left: 0,
    position: 'absolute',
    top: 0,
    width: '42%',
  },
  skeletonTileTall: {
    flex: 1,
  },
  skeletonTileColumn: {
    flex: 2,
    flexDirection: 'row',
    gap: 6,
  },
  skeletonTileCompact: {
    flex: 1,
  },
  skeletonTileHero: {
    flex: 1,
  },
});

export default styles;
