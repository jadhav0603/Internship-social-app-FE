import { StyleSheet } from 'react-native';
import { Colors } from '../../theme/colors';
import { Fonts } from '../../theme/fonts';
import { Glass } from '../../theme/glass';

export const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.bg.primary,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderBottomWidth: 0.5,
    borderBottomColor: 'rgba(255,255,255,0.08)',
    backgroundColor: Colors.bg.primary,
  },
  backButton: {
    ...Glass.iconButton,
  },
  title: {
    color: Colors.text.primary,
    fontSize: Fonts.size.xl,
    fontWeight: Fonts.weight.bold,
  },
  headerSpacer: {
    width: 40,
  },
  markAllBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  markAllText: {
    color: Colors.accent.purple,
    fontSize: Fonts.size.sm,
    fontWeight: Fonts.weight.medium,
  },
  chipsContainer: {
    paddingVertical: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: 'rgba(255,255,255,0.08)',
  },
  chipsScroll: {
    paddingHorizontal: 16,
    gap: 8,
  },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: Colors.bg.secondary,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  activeChip: {
    backgroundColor: 'rgba(123, 97, 255, 0.15)', // Light purple tint
    borderColor: Colors.accent.purple,
  },
  chipText: {
    color: Colors.text.secondary,
    fontSize: Fonts.size.md,
    fontWeight: Fonts.weight.medium,
  },
  activeChipText: {
    color: Colors.accent.purple,
    fontWeight: Fonts.weight.bold,
  },
  chipInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  chipBadge: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: Colors.accent.purple,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  chipBadgeActive: {
    backgroundColor: Colors.accent.purple,
  },
  chipBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: Fonts.weight.bold,
    lineHeight: 13,
  },
  chipBadgeTextActive: {
    color: '#000',
  },
  listContent: {
    paddingVertical: 8,
  },
  itemContainer: {
    flexDirection: 'row',
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  unreadItem: {
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
  },
  avatarContainer: {
    position: 'relative',
    marginRight: 12,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.bg.secondary,
  },
  avatarFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarFallbackText: {
    color: Colors.text.primary,
    fontWeight: Fonts.weight.bold,
    fontSize: Fonts.size.md,
  },
  iconBadge: {
    position: 'absolute',
    bottom: -4,
    right: -4,
    backgroundColor: Colors.bg.primary,
    borderRadius: 12,
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.bg.primary,
  },
  contentContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  text: {
    color: Colors.text.secondary,
    fontSize: Fonts.size.md,
    lineHeight: 20,
  },
  nameText: {
    color: Colors.text.primary,
    fontWeight: Fonts.weight.bold,
  },
  timeText: {
    color: Colors.text.tertiary,
    fontSize: Fonts.size.sm,
    marginTop: 4,
  },
  actionButtons: {
    flexDirection: 'row',
    marginLeft: 12,
    gap: 8,
  },
  acceptButton: {
    backgroundColor: Colors.accent.purple,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  acceptButtonText: {
    color: '#000',
    fontSize: Fonts.size.sm,
    fontWeight: Fonts.weight.bold,
  },
  declineButton: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  declineButtonText: {
    color: Colors.text.primary,
    fontSize: Fonts.size.sm,
    fontWeight: Fonts.weight.medium,
  },
  disabledActionButton: {
    opacity: 0.65,
  },
  stateWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    gap: 10,
  },
  stateText: {
    color: Colors.text.secondary,
    fontSize: Fonts.size.md,
    textAlign: 'center',
  },
  retryButton: {
    backgroundColor: Colors.accent.purple,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
  },
  retryButtonText: {
    color: '#000',
    fontSize: Fonts.size.sm,
    fontWeight: Fonts.weight.bold,
  },
  separator: {
    height: 0.5,
    backgroundColor: 'rgba(255,255,255,0.05)',
    marginLeft: 76,
  },
});
