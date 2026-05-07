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
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  postTile: {
    width: '31%',
    aspectRatio: 0.92,
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  postTileRaised: {
    marginTop: spacing.sm,
  },
  postImage: {
    width: '100%',
    height: '100%',
  },
  placeholderCard: {
    marginTop: spacing.sm,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 22,
    padding: spacing.lg,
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
