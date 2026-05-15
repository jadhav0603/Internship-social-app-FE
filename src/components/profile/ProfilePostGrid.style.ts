import {StyleSheet} from 'react-native';
import {Colors, Fonts, spacing} from '../../theme';

export const profilePostGridStyles = StyleSheet.create({
  loadingWrap: {
    minHeight: 220,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  loadingText: {
    color: Colors.text.secondary,
    fontSize: Fonts.size.base,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -2,
  },
  postTile: {
    width: '33.3333%',
    aspectRatio: 1,
    paddingHorizontal: 2,
    marginBottom: 4,
  },
  postTileCard: {
    flex: 1,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  skeletonTile: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: Colors.glass.borderSubtle,
  },
  postImage: {
    width: '100%',
    height: '100%',
  },
  textPostTile: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.sm,
  },
  textPostCaption: {
    color: Colors.text.primary,
    fontSize: Fonts.size.sm,
    lineHeight: 18,
    textAlign: 'center',
    fontWeight: Fonts.weight.semibold,
  },
  placeholderCard: {
    marginTop: spacing.sm,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 22,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: Colors.glass.borderSubtle,
  },
  placeholderTitle: {
    color: Colors.text.primary,
    fontSize: Fonts.size.xl,
    fontWeight: Fonts.weight.bold,
    marginBottom: spacing.xs,
  },
  placeholderText: {
    color: Colors.text.secondary,
    lineHeight: 22,
  },
});
