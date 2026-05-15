import {StyleSheet} from 'react-native';
import {Colors, Fonts} from '../../theme';

export const postsScreenStyles = StyleSheet.create({
  actionModal: {
    justifyContent: 'center',
    margin: 0,
    paddingHorizontal: 32,
  },
  actionSheet: {
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 12,
    backgroundColor: '#1C1E24',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
    gap: 10,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 8,
    },
    shadowOpacity: 0.45,
    shadowRadius: 16,
    elevation: 12,
  },
  actionTitle: {
    color: Colors.text.secondary,
    fontSize: Fonts.size.base,
    textAlign: 'center',
    marginBottom: 4,
  },
  confirmTitle: {
    color: Colors.text.primary,
    fontSize: Fonts.size.xl,
    fontWeight: Fonts.weight.bold,
    textAlign: 'center',
  },
  confirmText: {
    color: Colors.text.secondary,
    fontSize: Fonts.size.base,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 4,
  },
  actionSheetButton: {
    minHeight: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#26292F',
  },
  actionSheetButtonDanger: {
    backgroundColor: '#2A1A1A',
  },
  actionSheetButtonDangerText: {
    color: '#FF8B84',
    fontSize: Fonts.size.lg,
    fontWeight: Fonts.weight.semibold,
  },
  actionSheetCancel: {
    minHeight: 50,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#26292F',
  },
  actionSheetCancelText: {
    color: Colors.text.primary,
    fontSize: Fonts.size.lg,
    fontWeight: Fonts.weight.semibold,
  },
});
