import {StyleSheet} from 'react-native';

import {colors, spacing} from '../../../theme';

const TILE_GAP = spacing.xs;
const GRID_HORIZONTAL_PADDING = spacing.sm;

const styles = StyleSheet.create({
  badge: {
    position: 'absolute',
    top: spacing.xs,
    left: spacing.xs,
    zIndex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(7, 11, 23, 0.66)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  badgeText: {
    color: '#F8FAFC',
    fontSize: 11,
    fontWeight: '700',
  },
  card: {
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: spacing.md,
    marginTop: spacing.md,
    borderRadius: 20,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  cardAction: {
    marginTop: spacing.sm,
    color: colors.accentStrong,
    fontSize: 14,
    fontWeight: '700',
  },
  cardDescription: {
    marginTop: spacing.xs,
    color: colors.textSecondary,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
  cardTitle: {
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
  },
  emptyCard: {
    marginTop: spacing.md,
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
  footerSpacer: {
    height: spacing.xl,
  },
  footerText: {
    color: colors.textSecondary,
    fontSize: 13,
    textAlign: 'center',
  },
  gridContent: {
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
    paddingHorizontal: GRID_HORIZONTAL_PADDING,
  },
  heroCell: {
    width: '100%',
  },
  heroTile: {
    minHeight: 180,
  },
  loadingText: {
    color: colors.textSecondary,
    fontSize: 13,
  },
  mediaFill: {
    ...StyleSheet.absoluteFill,
  },
  mediaFrame: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
  },
  shimmer: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: '42%',
    backgroundColor: 'rgba(255, 255, 255, 0.13)',
    opacity: 0.72,
  },
  skeletonCell: {
    width: '50%',
    paddingHorizontal: TILE_GAP / 2,
    paddingBottom: TILE_GAP,
  },
  skeletonWrap: {
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
    paddingHorizontal: GRID_HORIZONTAL_PADDING,
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  skeletonTile: {
    aspectRatio: 1,
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  skeletonTileCard: {
    backgroundColor: colors.card,
  },
  skeletonTextTile: {
    backgroundColor: 'rgba(56, 189, 248, 0.14)',
  },
  skeletonBadgeShell: {
    backgroundColor: 'rgba(7, 11, 23, 0.58)',
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  skeletonImageFill: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
  },
  skeletonTextBody: {
    flex: 1,
    justifyContent: 'space-between',
    padding: spacing.sm,
  },
  skeletonTextTitleGroup: {
    gap: 6,
  },
  skeletonLine: {
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.11)',
  },
  skeletonBadgeLine: {
    width: 28,
    height: 10,
  },
  skeletonTextEyebrow: {
    width: 58,
    height: 12,
  },
  skeletonTextTitleLong: {
    width: '88%',
    height: 14,
  },
  skeletonTextTitleShort: {
    width: '64%',
    height: 14,
    marginTop: 6,
  },
  skeletonTitleLine: {
    width: '72%',
    height: 13,
  },
  skeletonSubtitleLine: {
    width: '48%',
    height: 11,
  },
  textTileBody: {
    flex: 1,
    justifyContent: 'space-between',
    padding: spacing.sm,
  },
  textTileCaption: {
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
    lineHeight: 18,
  },
  textTileKind: {
    color: 'rgba(248, 250, 252, 0.82)',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  tile: {
    aspectRatio: 1,
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  tileCell: {
    flex: 1,
    paddingHorizontal: TILE_GAP / 2,
    paddingBottom: TILE_GAP,
  },
  tileImage: {
    flex: 1,
  },
  tileOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(7, 11, 23, 0.12)',
  },
  tileMeta: {
    position: 'absolute',
    left: spacing.sm,
    right: spacing.sm,
    bottom: spacing.sm,
    gap: 3,
  },
  tileSubtitle: {
    color: 'rgba(248, 250, 252, 0.82)',
    fontSize: 11,
    fontWeight: '600',
  },
  tileTitle: {
    color: '#F8FAFC',
    fontSize: 13,
    fontWeight: '700',
  },
});

export {GRID_HORIZONTAL_PADDING, TILE_GAP};
export default styles;
