import { Dimensions, StyleSheet } from 'react-native';
import { NAV } from '../../global/constants';

export const SCREEN_HEIGHT = Dimensions.get('window').height;
export const REEL_HEIGHT = SCREEN_HEIGHT;
export const REEL_VIDEO_HEIGHT = SCREEN_HEIGHT - NAV.height - NAV.bottomOffset - 6;
const SHEET_HEIGHT = SCREEN_HEIGHT * 0.52;
export const SHEET_DISMISS_DISTANCE = 90;

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyListContent: {
    flexGrow: 1,
    minHeight: REEL_HEIGHT,
  },
  emptyState: {
    minHeight: REEL_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  backButton: {
    position: 'absolute',
    top: 46,
    left: 14,
    zIndex: 20,
    elevation: 20,
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.32)',
  },
  reelContainer: {
    height: REEL_HEIGHT,
    width: '100%',
    backgroundColor: '#000',
    overflow: 'hidden',
  },
  videoFrame: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: REEL_VIDEO_HEIGHT,
    overflow: 'hidden',
  },
  sharedReelOverlay: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 28,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 16,
    backgroundColor: 'rgba(0,0,0,0.28)',
  },
  sharedSenderName: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '800',
  },
  statusText: {
    color: '#fff',
    marginTop: 16,
    fontSize: 14,
    opacity: 0.7,
  },
  errorText: {
    color: '#ff4444',
    fontSize: 15,
    textAlign: 'center',
    paddingHorizontal: 40,
    marginBottom: 20,
  },
  retryButton: {
    paddingHorizontal: 30,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderRadius: 25,
  },
  retryText: {
    color: '#000',
    fontWeight: 'bold',
  },
  emptyText: {
    color: '#fff',
    fontSize: 16,
    opacity: 0.5,
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  backdropPressArea: {
    flex: 1,
  },
  sheet: {
    height: SHEET_HEIGHT,
    backgroundColor: '#111116',
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 20,
  },
  sheetDragArea: {
    paddingBottom: 2,
  },
  sheetHandle: {
    width: 42,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.28)',
    alignSelf: 'center',
    marginBottom: 14,
  },
  sheetTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 12,
  },
  commentsList: {
    flex: 1,
  },
  commentThread: {
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255,255,255,0.10)',
  },
  replyThread: {
    paddingVertical: 6,
    borderBottomWidth: 0,
  },
  commentRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  commentAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.10)',
    marginRight: 10,
  },
  replyAvatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.10)',
    marginRight: 9,
  },
  commentBody: {
    flex: 1,
    minWidth: 0,
  },
  commentBubble: {
    paddingRight: 8,
  },
  commentAuthor: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 3,
  },
  commentText: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: 14,
    lineHeight: 19,
  },
  replyButton: {
    alignSelf: 'flex-start',
    paddingTop: 6,
    paddingBottom: 2,
  },
  replyButtonText: {
    color: 'rgba(255,255,255,0.58)',
    fontSize: 12,
    fontWeight: '700',
  },
  repliesList: {
    marginTop: 5,
    marginLeft: 48,
  },
  replyTargetRow: {
    minHeight: 34,
    borderRadius: 17,
    paddingHorizontal: 14,
    marginTop: 8,
    backgroundColor: 'rgba(255,255,255,0.08)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  replyTargetText: {
    flex: 1,
    color: 'rgba(255,255,255,0.72)',
    fontSize: 12,
  },
  replyCancelText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '800',
  },
  commentInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingTop: 10,
  },
  commentInput: {
    flex: 1,
    minHeight: 44,
    borderRadius: 22,
    paddingHorizontal: 16,
    color: '#fff',
    backgroundColor: 'rgba(255,255,255,0.10)',
  },
  postButton: {
    height: 44,
    paddingHorizontal: 18,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
  },
  postButtonText: {
    color: '#000',
    fontWeight: '700',
  },
  sheetCentered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetEmptyText: {
    color: 'rgba(255,255,255,0.55)',
    textAlign: 'center',
    marginTop: 28,
  },
  relatedSection: {
    marginBottom: 18,
  },
  relatedSectionTitle: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 8,
  },
  relatedCaption: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: 14,
    lineHeight: 20,
  },
  hashtagWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  hashtagPill: {
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: 'rgba(255,255,255,0.10)',
  },
  hashtagText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
  relatedCommentText: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: 13,
    lineHeight: 18,
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 12,
  },
  selectedUserRow: {
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  userAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.10)',
    marginRight: 12,
  },
  userMeta: {
    flex: 1,
    minWidth: 0,
  },
  userName: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
  },
  userEmail: {
    color: 'rgba(255,255,255,0.48)',
    fontSize: 12,
    marginTop: 2,
  },
  sendButton: {
    minWidth: 68,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
  },
  sentButton: {
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  sendButtonText: {
    color: '#000',
    fontSize: 13,
    fontWeight: '700',
  },
  sentButtonText: {
    color: 'rgba(255,255,255,0.70)',
  },
  selectionCircle: {
    minWidth: 34,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  selectionCircleActive: {
    backgroundColor: '#ffffff',
    borderColor: '#ffffff',
  },
  selectionCheck: {
    color: '#000',
    fontSize: 10,
    fontWeight: '800',
  },
  shareSendButton: {
    height: 46,
    borderRadius: 23,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  shareSendButtonDisabled: {
    opacity: 0.4,
  },
  shareSendButtonText: {
    color: '#000',
    fontWeight: '800',
  },
});
