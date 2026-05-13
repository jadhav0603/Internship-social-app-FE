import { type CommentItem } from '../../types';

export const KEYBOARD_COMPOSER_GAP = 10;

export const DEFAULT_COMMENT_PERMISSIONS = {
  canEdit: false,
  canDelete: false,
  canModerate: false,
  canReply: true,
};

type EffectiveCommentPermissions = typeof DEFAULT_COMMENT_PERMISSIONS;

type KeyboardOverlapParams = {
  windowHeight: number;
  insetsBottom: number;
  endCoordinates?: {
    height?: number;
    screenY?: number;
  } | null;
};

type SheetHeightParams = {
  windowHeight: number;
  fontScale: number;
  insetsTop: number;
};

type CompactComposerParams = {
  windowHeight: number;
  fontScale: number;
};

export const getEffectiveCommentPermissions = (
  comment: CommentItem,
  currentUserId?: string,
  currentFirebaseUid?: string,
  currentUserEmail?: string,
  currentUserName?: string,
  canModeratePostComments: boolean = false,
): EffectiveCommentPermissions => {
  const permissions = comment.permissions || DEFAULT_COMMENT_PERMISSIONS;
  const normalizedCurrentEmail = currentUserEmail?.trim().toLowerCase();
  const normalizedAuthorEmail = comment.author?.email?.trim().toLowerCase();
  const normalizedCurrentName = currentUserName?.trim().toLowerCase();
  const normalizedAuthorName = comment.author?.displayName
    ?.trim()
    .toLowerCase();
  const isOwnComment =
    Boolean(currentUserId && comment.author?.id === currentUserId) ||
    Boolean(
      currentFirebaseUid && comment.author?.firebaseUid === currentFirebaseUid,
    ) ||
    Boolean(
      normalizedCurrentEmail &&
        normalizedAuthorEmail === normalizedCurrentEmail,
    ) ||
    Boolean(
      normalizedCurrentName && normalizedAuthorName === normalizedCurrentName,
    );
  const canManageOwnComment = isOwnComment && !comment.isDeleted;
  const canModerateComment = canModeratePostComments && !comment.isDeleted;

  return {
    ...permissions,
    canEdit: permissions.canEdit || canManageOwnComment,
    canDelete:
      permissions.canDelete || canManageOwnComment || canModerateComment,
    canModerate: permissions.canModerate || canModerateComment,
  };
};

export const getCommentActionVisibility = (
  comment?: CommentItem | null,
  permissions?: EffectiveCommentPermissions | null,
) => {
  const showReplyAction = Boolean(comment && permissions?.canReply);
  const showEditAction = Boolean(
    comment && permissions?.canEdit && !comment.isDeleted,
  );
  const showModerateAction = Boolean(
    comment &&
      permissions?.canModerate &&
      !comment.parentId &&
      !comment.isDeleted,
  );
  const showDeleteAction = Boolean(
    comment && permissions?.canDelete && !comment.isDeleted,
  );

  return {
    hasMenu:
      showReplyAction ||
      showEditAction ||
      showModerateAction ||
      showDeleteAction,
    showReplyAction,
    showEditAction,
    showModerateAction,
    showDeleteAction,
  };
};

export const getKeyboardOverlap = ({
  windowHeight,
  insetsBottom,
  endCoordinates,
}: KeyboardOverlapParams) => {
  if (!endCoordinates) {
    return 0;
  }

  const rawHeight = Math.max(0, endCoordinates.height || 0);
  const keyboardTop =
    typeof endCoordinates.screenY === 'number'
      ? endCoordinates.screenY
      : windowHeight - rawHeight;

  return Math.max(0, windowHeight - keyboardTop - insetsBottom);
};

export const isCompactCommentComposer = ({
  windowHeight,
  fontScale,
}: CompactComposerParams) => windowHeight < 720 || fontScale >= 1.2;

export const getCommentSheetHeight = ({
  windowHeight,
  fontScale,
  insetsTop,
}: SheetHeightParams) => {
  const heightRatio = windowHeight < 700 || fontScale >= 1.25 ? 0.7 : 0.76;
  const topClearance = Math.max(insetsTop, 12) + 12;

  return Math.min(windowHeight * heightRatio, windowHeight - topClearance);
};

export const getComposerBottomOffset = (
  keyboardOffset: number,
  composerGap: number = KEYBOARD_COMPOSER_GAP,
) => (keyboardOffset > 0 ? keyboardOffset + composerGap : 0);
