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
  confirmModal: {
    justifyContent: 'center',
    margin: 0,
    paddingHorizontal: 28,
  },
  confirmCard: {
    borderRadius: 22,
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 18,
    backgroundColor: '#1C1E24',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  confirmTitle: {
    color: Colors.text.primary,
    fontSize: Fonts.size.xl,
    fontWeight: Fonts.weight.bold,
    textAlign: 'center',
  },
  confirmMessage: {
    marginTop: 10,
    color: Colors.text.secondary,
    fontSize: Fonts.size.base,
    lineHeight: 22,
    textAlign: 'center',
  },
  confirmActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
  },
  confirmCancelButton: {
    flex: 1,
    minHeight: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#26292F',
  },
  confirmCancelText: {
    color: Colors.text.primary,
    fontSize: Fonts.size.base,
    fontWeight: Fonts.weight.semibold,
  },
  confirmDeleteButton: {
    flex: 1,
    minHeight: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#4A1F22',
  },
  confirmDeleteButtonDisabled: {
    opacity: 0.72,
  },
  confirmDeleteText: {
    color: '#FF8B84',
    fontSize: Fonts.size.base,
    fontWeight: Fonts.weight.semibold,
  },
});
