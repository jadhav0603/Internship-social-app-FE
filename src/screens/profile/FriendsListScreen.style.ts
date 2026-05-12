import {StyleSheet} from 'react-native';
import {Colors, Fonts, Glass} from '../../theme';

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
  listContent: {
    paddingVertical: 8,
  },
  itemContainer: {
    flexDirection: 'row',
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatarContainer: {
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
  nameText: {
    color: Colors.text.primary,
    fontWeight: Fonts.weight.bold,
    fontSize: Fonts.size.md,
    marginBottom: 4,
  },
  emailText: {
    color: Colors.text.secondary,
    fontSize: Fonts.size.sm,
  },
  actionButtonWrap: {
    marginLeft: 12,
  },
  unfriendButton: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
  },
  unfriendButtonText: {
    color: Colors.text.primary,
    fontSize: Fonts.size.sm,
    fontWeight: Fonts.weight.medium,
  },
  addFriendButton: {
    backgroundColor: Colors.accent.purple,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
  },
  addFriendButtonText: {
    color: '#000',
    fontSize: Fonts.size.sm,
    fontWeight: Fonts.weight.bold,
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
  // ─── Unfriend Modal ──────────────────────────────────────
  modalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 999,
    paddingHorizontal: 28,
  },
  modalCard: {
    width: '100%',
    backgroundColor: '#1C1C2A',
    borderRadius: 20,
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
  },
  modalIconWrap: {
    marginBottom: 16,
  },
  modalIconBg: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(255,59,48,0.18)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalIconText: {
    fontSize: 20,
    color: '#FF3B30',
    fontWeight: '700',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text.primary,
    marginBottom: 10,
    textAlign: 'center',
  },
  modalBody: {
    fontSize: 14,
    color: Colors.text.secondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  modalHighlight: {
    color: Colors.text.primary,
    fontWeight: '600',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  modalCancelBtn: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  modalCancelText: {
    color: Colors.text.primary,
    fontSize: 15,
    fontWeight: '600',
  },
  modalConfirmBtn: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FF3B30',
  },
  modalConfirmBtnDisabled: {
    opacity: 0.6,
  },
  modalConfirmText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
