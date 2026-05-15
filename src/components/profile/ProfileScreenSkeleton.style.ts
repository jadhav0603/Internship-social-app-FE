import {StyleSheet} from 'react-native';
import {Colors, spacing} from '../../theme';

export const profileScreenSkeletonStyles = StyleSheet.create({
  section: {
    width: '100%',
    paddingTop: 0,
    paddingBottom: spacing.sm,
    alignItems: 'center',
  },
  heroCardShell: {
    width: '100%',
    gap: spacing.xs,
  },
  cover: {
    width: '100%',
    height: 126,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  avatarShell: {
    position: 'absolute',
    top: 84,
    zIndex: 2,
  },
  avatar: {
    width: 82,
    height: 82,
    borderRadius: 41,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  heroCard: {
    width: '100%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    paddingHorizontal: spacing.lg,
    paddingTop: 54,
    paddingBottom: spacing.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  header: {
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  nameBlock: {
    width: 172,
    height: 22,
    borderRadius: 11,
    marginBottom: 8,
  },
  metaBlock: {
    width: 116,
    height: 12,
    borderRadius: 6,
  },
  bioBlock: {
    width: '78%',
    height: 12,
    borderRadius: 6,
    alignSelf: 'center',
    marginBottom: spacing.xs,
  },
  bioBlockShort: {
    width: '54%',
    marginBottom: spacing.sm,
  },
  statsStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    gap: spacing.sm,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  statValue: {
    width: 26,
    height: 18,
    borderRadius: 9,
  },
  statLabel: {
    width: 46,
    height: 10,
    borderRadius: 5,
  },
  actionRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  actionButton: {
    flex: 1,
    height: 38,
    borderRadius: 19,
  },
  tabsWrap: {
    width: '100%',
    paddingTop: spacing.xl,
  },
  tabsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  tabPill: {
    flex: 1,
    height: 34,
    borderRadius: 17,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  tile: {
    width: '31%',
    aspectRatio: 1,
    borderRadius: 18,
  },
  shimmerBase: {
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  shimmerFill: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  shimmerTrack: {
    width: '48%',
    height: '100%',
    backgroundColor: 'rgba(255,255,255,0.14)',
    opacity: 0.7,
  },
  lightShimmerBase: {
    backgroundColor: 'rgba(11,13,18,0.08)',
    borderColor: 'rgba(11,13,18,0.08)',
  },
  lightShimmerTrack: {
    backgroundColor: 'rgba(255,255,255,0.72)',
  },
  lightCard: {
    backgroundColor: '#FFFFFF',
    borderColor: 'rgba(11,13,18,0.08)',
  },
  lightCover: {
    backgroundColor: 'rgba(11,13,18,0.06)',
    borderColor: 'rgba(11,13,18,0.08)',
  },
});
