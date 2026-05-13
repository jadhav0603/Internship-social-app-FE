import { type CommentItem, type CommentPermissions } from '../../types';
import {
  getCommentActionVisibility,
  getCommentSheetHeight,
  getComposerBottomOffset,
  getEffectiveCommentPermissions,
  getKeyboardOverlap,
  isCompactCommentComposer,
} from './PostCommentsModal.utils';

const createPermissions = (
  overrides: Partial<CommentPermissions> = {},
): CommentPermissions => ({
  canEdit: false,
  canDelete: false,
  canModerate: false,
  canReply: true,
  ...overrides,
});

const createComment = (overrides: Partial<CommentItem> = {}): CommentItem => ({
  id: 'comment-1',
  postId: 'post-1',
  parentId: null,
  text: 'Hello world',
  originalText: 'Hello world',
  author: {
    id: 'author-1',
    displayName: 'Author',
    email: 'author@example.com',
    firebaseUid: 'author-firebase',
    photoURL: '',
    isVerified: false,
  },
  mentionedUserIds: [],
  mentions: [],
  mentionedNames: [],
  likesCount: 0,
  likeSummary: {
    totalLikes: 0,
    likedByCurrentUser: false,
    likedUserNames: [],
    likedUsers: [],
  },
  isLiked: false,
  repliesCount: 0,
  reportCount: 0,
  isEdited: false,
  isDeleted: false,
  deletedAt: null,
  isPinned: false,
  state: 'visible',
  replyingTo: null,
  permissions: createPermissions(),
  createdAt: '2026-05-13T10:00:00.000Z',
  updatedAt: '2026-05-13T10:00:00.000Z',
  ...overrides,
});

describe('PostCommentsModal utils', () => {
  it('derives owner permissions even when backend flags are false', () => {
    const comment = createComment();

    const permissions = getEffectiveCommentPermissions(
      comment,
      'author-1',
      undefined,
      'author@example.com',
      'Author',
      false,
    );

    expect(permissions.canEdit).toBe(true);
    expect(permissions.canDelete).toBe(true);
    expect(permissions.canModerate).toBe(false);
    expect(permissions.canReply).toBe(true);
  });

  it('shows pin only for non-deleted top-level comments when moderation is allowed', () => {
    const comment = createComment();

    expect(
      getCommentActionVisibility(
        comment,
        createPermissions({ canReply: true, canModerate: false }),
      ).showModerateAction,
    ).toBe(false);

    expect(
      getCommentActionVisibility(
        createComment({ parentId: 'parent-1' }),
        createPermissions({ canReply: true, canModerate: true }),
      ).showModerateAction,
    ).toBe(false);

    expect(
      getCommentActionVisibility(
        createComment({ isDeleted: true }),
        createPermissions({ canReply: true, canModerate: true }),
      ).showModerateAction,
    ).toBe(false);

    expect(
      getCommentActionVisibility(
        comment,
        createPermissions({ canReply: true, canModerate: true }),
      ).showModerateAction,
    ).toBe(true);
  });

  it('uses keyboard screenY when available to avoid oversized Android offsets', () => {
    const overlap = getKeyboardOverlap({
      windowHeight: 2400,
      insetsBottom: 24,
      endCoordinates: {
        height: 1100,
        screenY: 1500,
      },
    });

    expect(overlap).toBe(876);
    expect(getComposerBottomOffset(overlap)).toBe(886);
  });

  it('falls back to keyboard height when screenY is unavailable', () => {
    const overlap = getKeyboardOverlap({
      windowHeight: 1200,
      insetsBottom: 16,
      endCoordinates: {
        height: 360,
      },
    });

    expect(overlap).toBe(344);
  });

  it('keeps comment modal sizing consistent across device classes', () => {
    expect(
      isCompactCommentComposer({
        windowHeight: 680,
        fontScale: 1,
      }),
    ).toBe(true);

    expect(
      isCompactCommentComposer({
        windowHeight: 860,
        fontScale: 1,
      }),
    ).toBe(false);

    expect(
      getCommentSheetHeight({
        windowHeight: 2400,
        fontScale: 1,
        insetsTop: 32,
      }),
    ).toBeCloseTo(1824);
  });
});
