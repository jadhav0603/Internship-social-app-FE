import {StyleSheet} from 'react-native';

import {colors, spacing} from '../../../theme';

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xl,
    gap: spacing.md,
  },
  card: {
    borderRadius: 24,
    padding: spacing.md,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    gap: spacing.md,
  },
  sectionTitle: {
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
  },
  highlightText: {
    color: colors.accentStrong,
    fontWeight: '800',
  },
  recentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  recentIcon: {
    color: colors.textMuted,
    fontSize: 16,
    width: 18,
    textAlign: 'center',
  },
  recentText: {
    color: colors.textSecondary,
    fontSize: 15,
  },
  emptyRecentText: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 20,
  },
  trendingWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  trendingPill: {
    borderRadius: 999,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: 'rgba(45, 212, 255, 0.10)',
    borderWidth: 1,
    borderColor: 'rgba(45, 212, 255, 0.18)',
  },
  trendingPillText: {
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: '600',
  },
  suggestionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  suggestionHint: {
    color: colors.textMuted,
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  suggestionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
  },
  suggestionTextBlock: {
    flex: 1,
    gap: 2,
  },
  suggestionText: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  suggestionSubtitle: {
    color: colors.textMuted,
    fontSize: 12,
  },
  suggestionPill: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
    backgroundColor: 'rgba(111, 169, 255, 0.14)',
  },
  suggestionPillText: {
    color: colors.accentStrong,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImageShell: {
    width: '100%',
    height: '100%',
    borderRadius: 27,
  },
  avatarText: {
    fontSize: 20,
    fontWeight: '700',
  },
  accountCard: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.06)',
  },
  accountBody: {
    flex: 1,
    gap: spacing.xs,
  },
  accountHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  accountIdentity: {
    flex: 1,
  },
  accountNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  accountName: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  verifiedDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.accentStrong,
  },
  accountHandle: {
    color: colors.textMuted,
    fontSize: 13,
    marginTop: 2,
  },
  accountMetaPill: {
    alignItems: 'flex-end',
    gap: 4,
  },
  accountMeta: {
    color: colors.textMuted,
    fontSize: 12,
  },
  accountBio: {
    color: colors.textSecondary,
    fontSize: 14,
    lineHeight: 20,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  postTile: {
    width: '31%',
    minHeight: 118,
    borderRadius: 20,
    padding: spacing.sm,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  postTileCompact: {
    minHeight: 98,
  },
  postImage: {
    ...StyleSheet.absoluteFill,
  },
  postScrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(7, 11, 23, 0.28)',
  },
  postLabel: {
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
    zIndex: 1,
  },
  tagWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  tagPill: {
    minWidth: '47%',
    borderRadius: 18,
    padding: spacing.md,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
  },
  placeRow: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  placeThumbWrap: {
    width: 28,
    alignItems: 'center',
    paddingTop: 2,
  },
  placeDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.accentStrong,
    marginTop: 6,
  },
  placeThumb: {
    width: 22,
    height: 22,
    borderRadius: 11,
  },
  placeBody: {
    flex: 1,
  },
  placeName: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  placeMeta: {
    color: colors.textMuted,
    fontSize: 13,
    marginTop: 3,
  },
  placeVibe: {
    color: colors.textSecondary,
    fontSize: 14,
    marginTop: spacing.xs,
    lineHeight: 20,
  },
  tagCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
  },
  tagName: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  tagMeta: {
    color: colors.textMuted,
    fontSize: 13,
    marginTop: 4,
  },
  tagPulse: {
    color: colors.accentStrong,
    fontSize: 13,
    fontWeight: '700',
  },
  stateCard: {
    alignItems: 'flex-start',
  },
  emptyStateOrb: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(111, 169, 255, 0.12)',
    marginBottom: spacing.xs,
  },
  emptyStateOrbCore: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.accentStrong,
  },
  stateTitle: {
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
  },
  stateText: {
    color: colors.textSecondary,
    fontSize: 14,
    lineHeight: 21,
  },
  stateButton: {
    marginTop: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 16,
    backgroundColor: 'rgba(47, 126, 255, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(111, 169, 255, 0.35)',
  },
  stateButtonText: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
});

export default styles;
