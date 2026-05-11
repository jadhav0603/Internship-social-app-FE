import { StyleSheet } from 'react-native';
import {colors, spacing} from '../../../theme';

const styles = StyleSheet.create({
  container: {
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xl,
  },
  card: {
    gap: spacing.sm,
    borderRadius: 24,
    padding: spacing.md,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  column: {
    flex: 1,
    gap: spacing.sm,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  block: {
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  shimmer: {
    width: 110,
    height: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    opacity: 0.65,
  },
});

export default styles;