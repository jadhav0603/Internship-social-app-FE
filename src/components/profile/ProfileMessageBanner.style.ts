import {StyleSheet} from 'react-native';
import {Colors, Fonts, spacing} from '../../theme';

export const profileMessageBannerStyles = StyleSheet.create({
  messageBanner: {
    marginTop: spacing.md,
    marginHorizontal: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    backgroundColor: 'rgba(78,205,196,0.10)',
  },
  messageText: {
    flex: 1,
    color: Colors.text.primary,
    lineHeight: 20,
  },
  messageAction: {
    color: Colors.accent.teal,
    fontWeight: Fonts.weight.bold,
  },
});
