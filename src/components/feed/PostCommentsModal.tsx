import auth from '@react-native-firebase/auth';
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useNavigation } from '@react-navigation/native';
import { type NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  FlatList,
  Keyboard,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Modal from 'react-native-modal';
import Svg, { Path } from 'react-native-svg';
import { socialApi } from '../../api/socialApi';
import {
  getCachedProfile,
  getMyProfile,
  setCachedProfile,
} from '../../services/profile';
import { type BackendUser } from '../../services/backendAuth';
import { Colors } from '../../theme/colors';
import { Fonts } from '../../theme/fonts';
import { Spacing } from '../../theme/spacing';
import { CommentItem, MentionUser, Post } from '../../types';
import {
  formatCompactCount,
  formatRelativeTime,
} from '../../utils/socialFormatters';
import { SocialAvatar } from './SocialAvatar';
import { MentionSuggestionList } from './MentionSuggestionList';
import {
  ReplyIcon,
  EditIcon,
  TrashIcon,
  XIcon,
  PinIcon,
} from './CommentMenuIcons';
import { ExpandableText } from '../common/ExpandableText';
import { useMentionComposer } from '../../hooks/useMentionComposer';
import { useKeyboardSheetFix } from '../../hooks/useKeyboardSheetFix';
import { type RootStackParamList } from '../../navigation/RootNavigator';
import {
  getCommentActionVisibility,
  getCommentSheetHeight,
  getComposerBottomOffset,
  getEffectiveCommentPermissions,
  getKeyboardOverlap,
  isCompactCommentComposer,
  KEYBOARD_COMPOSER_GAP,
} from './PostCommentsModal.utils';

const PREMIUM_BLUE = Colors.accent.blue;
const PREMIUM_BLUE_LIGHT = Colors.accent.blueLight;
const PREMIUM_BLUE_DARK = Colors.accent.blueDark;
const COMMENT_QUICK_REACTIONS = [
  '\u2764\uFE0F',
  '\u{1F525}',
  '\u{1F44D}',
  '\u{1F64C}',
  '\u{1F44F}',
  '\u{1F389}',
  '\u{1F60D}',
  '\u{1F602}',
  '\u{1F62E}',
  '\u{1F970}',
  '\u{1F914}',
  '\u{1F4AF}',
  '\u{1F64F}',
  '\u{1F4AA}',
  '\u{1F604}',
  '\u{1F979}',
];

type PostCommentsModalProps = {
  visible: boolean;
  post: Post | null;
  focusCommentId?: string | null;
  onClose: () => void;
  onFocusHandled?: () => void;
  onPostUpdate: (postId: string, updater: (post: Post) => Post) => void;
};

type ReplyThreadState = {
  items: CommentItem[];
  page: number;
  hasMore: boolean;
  loading: boolean;
  loadingMore: boolean;
  loaded: boolean;
  error: string | null;
};

type ReplyTargetState = {
  id: string;
  parentId: string;
  name: string;
};

type CommentRowProps = {
  comment: CommentItem;
  highlightedCommentId?: string | null;
  isReply?: boolean;
  replyState?: ReplyThreadState;
  currentUserId?: string;
  currentFirebaseUid?: string;
  currentUserEmail?: string;
  currentUserName?: string;
  canModeratePostComments?: boolean;
  isBusy: (commentId: string) => boolean;
  onReply: (comment: CommentItem) => void;
  onToggleLike: (comment: CommentItem) => void;
  onToggleReplies: (comment: CommentItem) => void;
  onLoadMoreReplies: (commentId: string) => void;
  onOpenMenu: (comment: CommentItem, position?: { x: number; y: number; width: number; height: number }) => void;
  onPressUser: (userId?: string, username?: string) => void;
};

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const CloseIcon = () => (
  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
    <Path
      d="M18 6 6 18M6 6l12 12"
      stroke={Colors.text.secondary}
      strokeWidth={1.8}
      strokeLinecap="round"
    />
  </Svg>
);

const HeartIcon: React.FC<{ filled: boolean; size?: number }> = ({
  filled,
  size = 18,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"
      fill={filled ? Colors.like : 'none'}
      stroke={filled ? Colors.like : Colors.text.secondary}
      strokeWidth={filled ? 0 : 1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const MoreIcon: React.FC<{ size?: number }> = ({ size = 17 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M12 5a1.5 1.5 0 1 0 0 .001M12 12a1.5 1.5 0 1 0 0 .001M12 19a1.5 1.5 0 1 0 0 .001"
      stroke={Colors.text.secondary}
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const SendIcon = () => (
  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
    <Path
      d="M22 2 11 13"
      stroke={Colors.text.primary}
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M22 2 15 22l-4-9-9-4 20-7z"
      stroke={Colors.text.primary}
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const createEmptyReplyState = (): ReplyThreadState => ({
  items: [],
  page: 1,
  hasMore: false,
  loading: false,
  loadingMore: false,
  loaded: false,
  error: null,
});

const clampCount = (value: number) => Math.max(0, value);

const insertCommentAfterPinned = (
  items: CommentItem[],
  nextComment: CommentItem,
) => {
  const pinnedCount = items.findIndex(item => !item.isPinned);

  if (pinnedCount === -1) {
    return [...items, nextComment];
  }

  return [
    ...items.slice(0, pinnedCount),
    nextComment,
    ...items.slice(pinnedCount),
  ];
};

const patchCommentInItems = (
  items: CommentItem[],
  commentId: string,
  updater: (comment: CommentItem) => CommentItem,
) => items.map(item => (item.id === commentId ? updater(item) : item));

const upsertComment = (items: CommentItem[], nextComment: CommentItem) => {
  const existingIndex = items.findIndex(item => item.id === nextComment.id);

  if (existingIndex === -1) {
    return insertCommentAfterPinned(items, nextComment);
  }

  return items.map(item => (item.id === nextComment.id ? nextComment : item));
};

const mergeReplyWithTarget = (
  items: CommentItem[],
  targetComment?: CommentItem | null,
) => {
  if (!targetComment || items.some(item => item.id === targetComment.id)) {
    return items;
  }

  return [...items, targetComment];
};

const escapeRegex = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const renderMentionText = (
  text: string,
  mentions: MentionUser[] = [],
  onPressUser?: (userId?: string, username?: string) => void,
) => {
  if (!mentions.length || !text) {
    return text;
  }

  const displayNames = mentions
    .map(user => user.displayName?.trim())
    .filter((name): name is string => Boolean(name))
    .sort((left, right) => right.length - left.length);

  if (!displayNames.length) {
    return text;
  }

  const matcher = new RegExp(
    `@(${displayNames.map(escapeRegex).join('|')})(?=$|\\s|[.,!?])`,
    'g',
  );
  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = matcher.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const matchedUser = mentions.find(
      user => user.displayName?.trim() === match?.[1],
    );
    nodes.push(
      <Text
        key={`${match[1]}-${match.index}`}
        style={styles.mentionText}
        onPress={
          matchedUser && onPressUser
            ? () => onPressUser(matchedUser.id, matchedUser.displayName)
            : undefined
        }
      >
        @{match[1]}
      </Text>,
    );
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
};

const CommentRow: React.FC<CommentRowProps> = ({
  comment,
  highlightedCommentId,
  isReply = false,
  replyState,
  currentUserId,
  currentFirebaseUid,
  currentUserEmail,
  currentUserName,
  canModeratePostComments,
  isBusy,
  onReply,
  onToggleLike,
  onToggleReplies,
  onLoadMoreReplies,
  onOpenMenu,
  onPressUser,
}) => {
  const menuButtonRef = useRef<View>(null);

  const visibleText = comment.text;
  const timeLabel = formatRelativeTime(comment.createdAt);
  const permissions = getEffectiveCommentPermissions(
    comment,
    currentUserId,
    currentFirebaseUid,
    currentUserEmail,
    currentUserName,
    canModeratePostComments,
  );
  const menuActions = getCommentActionVisibility(comment, permissions);

  return (
    <View style={[styles.commentShell, isReply ? styles.replyShell : null]}>
      <View style={styles.commentRow}>
        <Pressable
          style={styles.commentAvatarWrap}
          disabled={!comment.author?.id}
          onPress={() =>
            onPressUser(comment.author?.id, comment.author?.displayName)
          }
        >
          <SocialAvatar
            name={comment.author?.displayName || 'User'}
            uri={comment.author?.photoURL}
            size={isReply ? 30 : 38}
          />
        </Pressable>

        <View
          style={[
            styles.commentContent,
            highlightedCommentId === comment.id
              ? styles.highlightedCommentContent
              : null,
          ]}
        >
          <View style={styles.commentHeaderRow}>
            <View style={styles.commentHeaderCopy}>
              <Pressable
                style={styles.headerMetaItem}
                disabled={!comment.author?.id}
                onPress={() =>
                  onPressUser(comment.author?.id, comment.author?.displayName)
                }
              >
                <Text style={styles.commentAuthor}>
                  {comment.author?.displayName || 'User'}
                </Text>
              </Pressable>
              {timeLabel ? (
                <Text style={[styles.commentTime, styles.headerMetaItem]}>
                  {timeLabel}
                </Text>
              ) : null}
              {comment.isPinned && !isReply ? (
                <View style={styles.headerMetaItem}>
                  <PinIcon size={13} color={Colors.text.secondary} />
                </View>
              ) : null}
              {comment.isEdited ? (
                <View style={styles.headerMetaItem}>
                  <EditIcon size={12} color={Colors.text.secondary} />
                </View>
              ) : null}
            </View>

            <View style={styles.commentHeaderActions}>
              <Pressable
                disabled={isBusy(comment.id)}
                onPress={() => onToggleLike(comment)}
                hitSlop={6}
                style={[
                  styles.commentLikeButtonTop,
                  comment.isLiked ? styles.commentLikeButtonTopActive : null,
                ]}
              >
                <HeartIcon filled={comment.isLiked} size={15} />
                {comment.likesCount > 0 ? (
                  <Text
                    style={styles.commentLikeCount}
                    maxFontSizeMultiplier={1.1}
                  >
                    {formatCompactCount(comment.likesCount)}
                  </Text>
                ) : null}
              </Pressable>

              {menuActions.hasMenu ? (
                <Pressable
                  ref={menuButtonRef}
                  hitSlop={6}
                  testID={`comment-menu-button-${comment.id}`}
                  style={styles.menuButton}
                  onPress={() => {
                    menuButtonRef.current?.measureInWindow((x, y, width, height) => {
                      onOpenMenu(comment, { x, y, width, height });
                    });
                  }}
                >
                  <MoreIcon size={16} />
                </Pressable>
              ) : null}
            </View>
          </View>

          {comment.replyingTo?.user?.displayName ? (
            <Text style={styles.replyingToText}>
              Replying to{' '}
              <Text
                style={styles.replyingToLink}
                onPress={
                  comment.replyingTo.user?.id
                    ? () =>
                      onPressUser(
                        comment.replyingTo?.user?.id,
                        comment.replyingTo?.user?.displayName,
                      )
                    : undefined
                }
              >
                {comment.replyingTo.user.displayName}
              </Text>
            </Text>
          ) : null}

          {/* Render comment text with @mentions highlighted */}
          <ExpandableText
            numberOfLines={1}
            style={[
              styles.commentText,
              comment.isDeleted ? styles.deletedCommentText : null,
            ]}
            showMoreStyle={{ color: PREMIUM_BLUE }}
            showLessStyle={{ color: PREMIUM_BLUE }}>
            {renderMentionText(visibleText, comment.mentions, onPressUser)}
          </ExpandableText>

          <View style={styles.commentFooterRow}>
            <View style={styles.commentFooterLeft}>
              {permissions.canReply ? (
                <Pressable
                  style={styles.commentFooterAction}
                  onPress={() => onReply(comment)}
                >
                  <Text
                    style={styles.commentActionText}
                    maxFontSizeMultiplier={1.15}
                  >
                    Reply
                  </Text>
                </Pressable>
              ) : null}

              {!isReply && comment.repliesCount > 0 ? (
                <Pressable
                  style={styles.commentFooterAction}
                  onPress={() => onToggleReplies(comment)}
                >
                  <Text style={styles.commentActionText}>
                    {replyState?.loaded && replyState.items.length > 0
                      ? 'Hide replies'
                      : `View ${comment.repliesCount} repl${comment.repliesCount === 1 ? 'y' : 'ies'
                      }`}
                  </Text>
                </Pressable>
              ) : null}
            </View>
          </View>

          {!isReply && replyState?.loaded && replyState.items.length > 0 ? (
            <View style={styles.repliesWrap}>
              {replyState.items.map(reply => (
                <CommentRow
                  key={reply.id}
                  comment={reply}
                  highlightedCommentId={highlightedCommentId}
                  isReply
                  currentUserId={currentUserId}
                  currentFirebaseUid={currentFirebaseUid}
                  currentUserEmail={currentUserEmail}
                  currentUserName={currentUserName}
                  canModeratePostComments={canModeratePostComments}
                  isBusy={isBusy}
                  onReply={onReply}
                  onToggleLike={onToggleLike}
                  onToggleReplies={onToggleReplies}
                  onLoadMoreReplies={onLoadMoreReplies}
                  onOpenMenu={onOpenMenu}
                  onPressUser={onPressUser}
                />
              ))}

              {replyState.hasMore ? (
                <Pressable
                  disabled={replyState.loadingMore}
                  onPress={() => onLoadMoreReplies(comment.id)}
                  style={styles.moreRepliesButton}
                >
                  {replyState.loadingMore ? (
                    <ActivityIndicator
                      size="small"
                      color={Colors.text.secondary}
                    />
                  ) : (
                    <Text style={styles.moreRepliesText}>
                      Load more replies
                    </Text>
                  )}
                </Pressable>
              ) : null}
            </View>
          ) : null}

          {!isReply && replyState?.loading ? (
            <View style={styles.inlineLoader}>
              <ActivityIndicator size="small" color={Colors.text.secondary} />
            </View>
          ) : null}

          {!isReply && replyState?.error ? (
            <Pressable
              onPress={() => onToggleReplies(comment)}
              style={styles.inlineActionButton}
            >
              <Text style={styles.inlineActionButtonText}>Retry replies</Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    </View>
  );
};

export const PostCommentsModal: React.FC<PostCommentsModalProps> = ({
  visible,
  post,
  focusCommentId,
  onClose,
  onFocusHandled,
  onPostUpdate,
}) => {
  const navigation = useNavigation<NavigationProp>();
  const insets = useSafeAreaInsets();
  const {
    fontScale,
    height: windowHeight,
    width: windowWidth,
  } = useWindowDimensions();
  const screenFrame = Dimensions.get('screen');
  const modalHeight = Math.max(windowHeight, screenFrame.height);
  const modalWidth = Math.max(windowWidth, screenFrame.width);
  const commentsListRef = useRef<FlatList<CommentItem>>(null);
  const firebaseUser = auth().currentUser;
  const [backendProfile, setBackendProfile] = useState<BackendUser | null>(() =>
    getCachedProfile(),
  );
  const resolvedProfile = backendProfile || getCachedProfile();
  const postId = post?.id;
  const currentUserName =
    resolvedProfile?.displayName ||
    firebaseUser?.displayName ||
    firebaseUser?.email?.split('@')[0] ||
    'You';
  const currentUserEmail = resolvedProfile?.email || firebaseUser?.email || '';
  const canModeratePostComments =
    Boolean(resolvedProfile?.id && post?.user?.id === resolvedProfile.id) ||
    Boolean(
      firebaseUser?.uid && post?.user?.firebaseUid === firebaseUser.uid,
    ) ||
    Boolean(
      currentUserName &&
      post?.user?.displayName &&
      post.user.displayName.trim().toLowerCase() ===
      currentUserName.trim().toLowerCase(),
    );
  const currentUserAvatar =
    resolvedProfile?.photoURL || firebaseUser?.photoURL || '';

  const [comments, setComments] = useState<CommentItem[]>([]);
  const [replyThreads, setReplyThreads] = useState<
    Record<string, ReplyThreadState>
  >({});
  const [busyCommentIds, setBusyCommentIds] = useState<Record<string, boolean>>(
    {},
  );
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [replyTarget, setReplyTarget] = useState<ReplyTargetState | null>(null);
  const [editTarget, setEditTarget] = useState<CommentItem | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [menuComment, setMenuComment] = useState<CommentItem | null>(null);
  const [menuPosition, setMenuPosition] = useState<{ x: number, y: number, width: number, height: number } | null>(null);
  const [pendingFocusCommentId, setPendingFocusCommentId] = useState<
    string | null
  >(null);
  const [highlightedCommentId, setHighlightedCommentId] = useState<
    string | null
  >(null);
  const [scrollTargetCommentId, setScrollTargetCommentId] = useState<
    string | null
  >(null);

  const {
    rootRef,
    keyboardOffset,
    maxAvailableHeight,
    onSheetLayout,
  } = useKeyboardSheetFix({
    minHeight: 280,
    topGap: 12,
  });

  // ── Mention Composer ─────────────────────────────────────────────────────
  const {
    text: composerText,
    onTextChange: onComposerTextChange,
    mentionQuery,
    mentionedUsers,
    suggestions: mentionSuggestions,
    searching: mentionSearching,
    insertMention,
    clearComposer,
  } = useMentionComposer();

  useEffect(() => {
    if (!visible) {
      return;
    }

    const cached = getCachedProfile();

    if (cached) {
      setBackendProfile(cached);
      return;
    }

    let cancelled = false;

    const hydrateCurrentUser = async () => {
      const user = auth().currentUser;
      const token = await user?.getIdToken();

      if (!token) {
        return;
      }

      const profile = await getMyProfile(token);

      if (!cancelled) {
        setCachedProfile(profile);
        setBackendProfile(profile);
      }
    };

    hydrateCurrentUser().catch(() => { });

    return () => {
      cancelled = true;
    };
  }, [visible]);

  const markBusy = useCallback((commentId: string, busy: boolean) => {
    setBusyCommentIds(current => {
      if (busy) {
        return {
          ...current,
          [commentId]: true,
        };
      }

      const next = { ...current };
      delete next[commentId];
      return next;
    });
  }, []);

  const patchTopLevelComment = useCallback(
    (commentId: string, updater: (comment: CommentItem) => CommentItem) => {
      setComments(current => patchCommentInItems(current, commentId, updater));
    },
    [],
  );

  const patchReplyThreadComment = useCallback(
    (
      parentId: string,
      commentId: string,
      updater: (comment: CommentItem) => CommentItem,
    ) => {
      setReplyThreads(current => {
        const thread = current[parentId];
        if (!thread) {
          return current;
        }

        return {
          ...current,
          [parentId]: {
            ...thread,
            items: patchCommentInItems(thread.items, commentId, updater),
          },
        };
      });
    },
    [],
  );

  const loadComments = useCallback(
    async (nextPage: number, mode: 'replace' | 'append' | 'refresh') => {
      if (!postId) {
        return;
      }

      if (mode === 'append') {
        setLoadingMore(true);
      } else if (mode === 'refresh') {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      if (mode !== 'append') {
        setError(null);
      }

      try {
        const response = await socialApi.getPostComments(postId, nextPage, 15);
        setComments(current =>
          mode === 'append'
            ? [
              ...current,
              ...response.items.filter(
                nextComment =>
                  !current.some(
                    existingComment => existingComment.id === nextComment.id,
                  ),
              ),
            ]
            : response.items,
        );
        setPage(response.page);
        setHasMore(response.hasMore);
      } catch (nextError) {
        setError(
          nextError instanceof Error
            ? nextError.message
            : 'Unable to load comments.',
        );
      } finally {
        setLoading(false);
        setLoadingMore(false);
        setRefreshing(false);
      }
    },
    [postId],
  );

  const loadReplies = useCallback(
    async (
      commentId: string,
      nextPage: number,
      append: boolean,
      preserveComment?: CommentItem | null,
    ) => {
      setReplyThreads(current => ({
        ...current,
        [commentId]: {
          ...(current[commentId] || createEmptyReplyState()),
          loading: !append,
          loadingMore: append,
          error: null,
        },
      }));

      try {
        const response = await socialApi.getCommentReplies(
          commentId,
          nextPage,
          10,
        );
        setReplyThreads(current => {
          const thread = current[commentId] || createEmptyReplyState();

          return {
            ...current,
            [commentId]: {
              items: append
                ? [
                  ...thread.items,
                  ...response.items.filter(
                    nextReply =>
                      !thread.items.some(
                        existingReply => existingReply.id === nextReply.id,
                      ),
                  ),
                ]
                : mergeReplyWithTarget(response.items, preserveComment),
              page: response.page,
              hasMore: response.hasMore,
              loading: false,
              loadingMore: false,
              loaded: true,
              error: null,
            },
          };
        });
        patchTopLevelComment(commentId, () => response.parentComment);
      } catch (nextError) {
        setReplyThreads(current => ({
          ...current,
          [commentId]: {
            ...(current[commentId] || createEmptyReplyState()),
            loading: false,
            loadingMore: false,
            loaded: false,
            error:
              nextError instanceof Error
                ? nextError.message
                : 'Unable to load replies.',
          },
        }));
      }
    },
    [patchTopLevelComment],
  );

  useEffect(() => {
    if (!visible || !postId) {
      setMenuComment(null);
      setPendingFocusCommentId(null);
      setHighlightedCommentId(null);
      setScrollTargetCommentId(null);
      setReplyTarget(null);
      setEditTarget(null);
      return;
    }

    clearComposer();
    setReplyTarget(null);
    setEditTarget(null);
    setReplyThreads({});
    setBusyCommentIds({});
    setHighlightedCommentId(null);
    setScrollTargetCommentId(null);
    loadComments(1, 'replace').catch(() => { });
  }, [clearComposer, loadComments, postId, visible]);

  useEffect(() => {
    if (!visible || !focusCommentId) {
      return;
    }

    setPendingFocusCommentId(focusCommentId);
    onFocusHandled?.();
  }, [focusCommentId, onFocusHandled, visible]);

  useEffect(() => {
    if (!visible || !postId || !pendingFocusCommentId || loading) {
      return;
    }

    let cancelled = false;

    const resolveCommentContext = async () => {
      try {
        const context = await socialApi.getCommentContext(
          pendingFocusCommentId,
        );

        if (cancelled || context.postId !== postId) {
          return;
        }

        setComments(current => upsertComment(current, context.topLevelComment));
        setHighlightedCommentId(context.targetComment.id);
        setScrollTargetCommentId(context.topLevelCommentId);

        if (context.targetComment.parentId) {
          setReplyThreads(current => {
            const existingThread =
              current[context.topLevelCommentId] || createEmptyReplyState();

            return {
              ...current,
              [context.topLevelCommentId]: {
                ...existingThread,
                loaded: true,
                items: mergeReplyWithTarget(
                  existingThread.items,
                  context.targetComment,
                ),
              },
            };
          });

          await loadReplies(
            context.topLevelCommentId,
            1,
            false,
            context.targetComment,
          );
        }
      } catch {
        // Best effort focus resolution for notification navigation.
      } finally {
        if (!cancelled) {
          setPendingFocusCommentId(null);
        }
      }
    };

    resolveCommentContext().catch(() => { });

    return () => {
      cancelled = true;
    };
  }, [loadReplies, loading, pendingFocusCommentId, postId, visible]);

  useEffect(() => {
    if (!visible || !scrollTargetCommentId || comments.length === 0) {
      return;
    }

    const index = comments.findIndex(
      comment => comment.id === scrollTargetCommentId,
    );

    if (index < 0) {
      return;
    }

    const timer = setTimeout(() => {
      commentsListRef.current?.scrollToIndex({
        index,
        animated: true,
        viewPosition: 0.2,
      });
    }, 180);

    return () => clearTimeout(timer);
  }, [comments, scrollTargetCommentId, visible]);

  const handleRefresh = useCallback(() => {
    loadComments(1, 'refresh').catch(() => { });
  }, [loadComments]);

  const handleLoadMore = useCallback(() => {
    if (!hasMore || loadingMore) {
      return;
    }

    loadComments(page + 1, 'append').catch(() => { });
  }, [hasMore, loadComments, loadingMore, page]);

  const handleToggleReplies = useCallback(
    (comment: CommentItem) => {
      const thread = replyThreads[comment.id];

      if (thread?.loaded && thread.items.length > 0) {
        setReplyThreads(current => ({
          ...current,
          [comment.id]: {
            ...thread,
            loaded: false,
          },
        }));
        return;
      }

      loadReplies(comment.id, 1, false).catch(() => { });
    },
    [loadReplies, replyThreads],
  );

  const handleLoadMoreReplies = useCallback(
    (commentId: string) => {
      const thread = replyThreads[commentId];

      if (!thread || !thread.hasMore || thread.loadingMore) {
        return;
      }

      loadReplies(commentId, thread.page + 1, true).catch(() => { });
    },
    [loadReplies, replyThreads],
  );

  const handleReply = useCallback(
    (comment: CommentItem) => {
      setEditTarget(null);
      clearComposer();
      setReplyTarget({
        id: comment.id,
        parentId: comment.parentId || comment.id,
        name: comment.author?.displayName || 'User',
      });
    },
    [clearComposer],
  );

  const handleEdit = useCallback(
    (comment: CommentItem) => {
      setReplyTarget(null);
      setEditTarget(comment);
      onComposerTextChange(comment.originalText || comment.text);
    },
    [onComposerTextChange],
  );

  const handleCancelComposerMode = useCallback(() => {
    setReplyTarget(null);
    setEditTarget(null);
    clearComposer();
  }, [clearComposer]);

  const handleToggleCommentLike = useCallback(
    async (comment: CommentItem) => {
      markBusy(comment.id, true);

      const applyLikeState = (
        targetComment: CommentItem,
        isLiked: boolean,
        likesCount: number,
      ) => ({
        ...targetComment,
        isLiked,
        likesCount,
        likeSummary: {
          ...targetComment.likeSummary,
          likedByCurrentUser: isLiked,
          totalLikes: likesCount,
        },
      });

      const optimisticLiked = !comment.isLiked;
      const optimisticLikesCount = clampCount(
        comment.likesCount + (optimisticLiked ? 1 : -1),
      );

      if (comment.parentId) {
        patchReplyThreadComment(comment.parentId, comment.id, targetComment =>
          applyLikeState(targetComment, optimisticLiked, optimisticLikesCount),
        );
      } else {
        patchTopLevelComment(comment.id, targetComment =>
          applyLikeState(targetComment, optimisticLiked, optimisticLikesCount),
        );
      }

      try {
        const response = await socialApi.toggleCommentLike(comment.id);

        if (comment.parentId) {
          patchReplyThreadComment(comment.parentId, comment.id, targetComment =>
            applyLikeState(
              targetComment,
              response.action === 'liked',
              optimisticLikesCount,
            ),
          );
        } else {
          patchTopLevelComment(comment.id, targetComment =>
            applyLikeState(
              targetComment,
              response.action === 'liked',
              optimisticLikesCount,
            ),
          );
        }
      } catch {
        if (comment.parentId) {
          patchReplyThreadComment(comment.parentId, comment.id, () => comment);
        } else {
          patchTopLevelComment(comment.id, () => comment);
        }
      } finally {
        markBusy(comment.id, false);
      }
    },
    [markBusy, patchReplyThreadComment, patchTopLevelComment],
  );

  const handleDeleteComment = useCallback(
    async (comment: CommentItem) => {
      markBusy(comment.id, true);

      try {
        await socialApi.deleteComment(comment.id);

        // Decrement post comment count
        onPostUpdate(comment.postId, currentPost => ({
          ...currentPost,
          commentsCount: clampCount(currentPost.commentsCount - 1),
        }));

        if (comment.parentId) {
          // Reply: remove it from the reply thread entirely
          setReplyThreads(current => {
            const thread = current[comment.parentId!];
            if (!thread) {
              return current;
            }
            return {
              ...current,
              [comment.parentId!]: {
                ...thread,
                items: thread.items.filter(r => r.id !== comment.id),
              },
            };
          });
          // Decrement the parent's repliesCount
          patchTopLevelComment(comment.parentId, c => ({
            ...c,
            repliesCount: clampCount(c.repliesCount - 1),
          }));
        } else {
          // Top-level: remove comment AND its entire reply thread from state
          setComments(current => current.filter(c => c.id !== comment.id));
          setReplyThreads(current => {
            const next = { ...current };
            delete next[comment.id];
            return next;
          });
        }
      } catch (actionError) {
        Alert.alert(
          'Unable to delete comment',
          actionError instanceof Error
            ? actionError.message
            : 'Please try again.',
        );
      } finally {
        markBusy(comment.id, false);
      }
    },
    [markBusy, onPostUpdate, patchTopLevelComment],
  );

  const handleTogglePin = useCallback(
    async (comment: CommentItem) => {
      markBusy(comment.id, true);

      try {
        await socialApi.pinComment(comment.id, !comment.isPinned);
        await loadComments(1, 'replace');
      } catch (actionError) {
        Alert.alert(
          'Unable to update pin',
          actionError instanceof Error
            ? actionError.message
            : 'Please try again.',
        );
      } finally {
        markBusy(comment.id, false);
      }
    },
    [loadComments, markBusy],
  );

  const handleOpenMenu = useCallback((comment: CommentItem, position?: { x: number, y: number, width: number, height: number }) => {
    setMenuComment(comment);
    if (position) {
      setMenuPosition(position);
    }
  }, []);

  const handleOpenProfile = useCallback(
    (userId?: string, username?: string) => {
      const normalizedUserId = userId?.trim();

      if (!normalizedUserId) {
        return;
      }

      navigation.navigate('UserProfile', {
        userId: normalizedUserId,
        username,
        source: 'internal',
      });
    },
    [navigation],
  );

  const handleQuickEmojiPress = useCallback(
    (emoji: string) => {
      const nextValue = composerText
        ? `${composerText}${composerText.endsWith(' ') ? '' : ' '}${emoji}`
        : emoji;
      onComposerTextChange(nextValue);
    },
    [composerText, onComposerTextChange],
  );

  const handleSubmit = useCallback(async () => {
    if (!post) {
      return;
    }

    const trimmedText = composerText.trim();
    if (!trimmedText || submitting) {
      return;
    }

    setSubmitting(true);

    try {
      const mentionedUserIds = mentionedUsers.map(user => user.id);

      if (editTarget) {
        const response = await socialApi.updateComment(
          editTarget.id,
          trimmedText,
          mentionedUserIds.length > 0
            ? mentionedUserIds
            : editTarget.mentionedUserIds,
        );
        const nextComment = response.comment;

        if (editTarget.parentId) {
          patchReplyThreadComment(
            editTarget.parentId,
            editTarget.id,
            () => nextComment,
          );
        } else {
          patchTopLevelComment(editTarget.id, () => nextComment);
        }
      } else if (replyTarget) {
        const response = await socialApi.replyToComment(
          replyTarget.id,
          trimmedText,
          mentionedUserIds,
        );
        const nextReply = response.comment;

        onPostUpdate(post.id, currentPost => ({
          ...currentPost,
          commentsCount: currentPost.commentsCount + 1,
        }));

        patchTopLevelComment(replyTarget.parentId, currentComment => ({
          ...currentComment,
          repliesCount: currentComment.repliesCount + 1,
        }));

        setReplyThreads(current => {
          const thread = current[replyTarget.parentId];
          return {
            ...current,
            [replyTarget.parentId]: {
              ...(thread || createEmptyReplyState()),
              loaded: true,
              items: [...(thread?.items || []), nextReply],
            },
          };
        });
      } else {
        const response = await socialApi.createPostComment(
          post.id,
          trimmedText,
          mentionedUserIds,
        );
        const nextComment = response.comment;

        onPostUpdate(post.id, currentPost => ({
          ...currentPost,
          commentsCount: currentPost.commentsCount + 1,
        }));

        setComments(current => insertCommentAfterPinned(current, nextComment));
      }

      clearComposer();
      setReplyTarget(null);
      setEditTarget(null);
    } catch (actionError) {
      Alert.alert(
        editTarget ? 'Unable to edit comment' : 'Unable to add comment',
        actionError instanceof Error
          ? actionError.message
          : 'Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  }, [
    composerText,
    onPostUpdate,
    patchReplyThreadComment,
    patchTopLevelComment,
    post,
    editTarget,
    replyTarget,
    submitting,
    clearComposer,
    mentionedUsers,
  ]);

  const commentTitle = useMemo(() => {
    const count = post?.commentsCount || comments.length;
    return `${formatCompactCount(count)} comment${count === 1 ? '' : 's'}`;
  }, [comments.length, post?.commentsCount]);
  const menuPermissions = menuComment
    ? getEffectiveCommentPermissions(
      menuComment,
      resolvedProfile?.id,
      firebaseUser?.uid,
      currentUserEmail,
      currentUserName,
      canModeratePostComments,
    )
    : null;
  const menuActions = getCommentActionVisibility(menuComment, menuPermissions);
  const isCompactComposer = isCompactCommentComposer({
    windowHeight: modalHeight,
    fontScale,
  });
  const sheetHeight = useMemo(() => {
    return getCommentSheetHeight({
      windowHeight: modalHeight,
      fontScale,
      insetsTop: insets.top,
    });
  }, [fontScale, insets.top, modalHeight]);
  const composerBottomOffset =
    Platform.OS === 'ios'
      ? getComposerBottomOffset(keyboardOffset, KEYBOARD_COMPOSER_GAP)
      : 0; // Android: translateY already moved sheet above keyboard — NO extra lift

  const androidSheetTranslateY =
    Platform.OS === 'android' ? -keyboardOffset : 0;

  const dynamicSheetHeight = maxAvailableHeight ?? sheetHeight;

  return (
    <Modal
      isVisible={visible}
      onBackdropPress={onClose}
      onBackButtonPress={onClose}
      swipeDirection="down"
      onSwipeComplete={onClose}
      deviceHeight={modalHeight}
      deviceWidth={modalWidth}
      statusBarTranslucent
      style={styles.modal}
      backdropOpacity={0}
      backdropTransitionOutTiming={0}
      propagateSwipe
    >
      <View ref={rootRef} style={{ flex: 1, justifyContent: 'flex-end' }}>
        <View
          onLayout={onSheetLayout}
          style={[
            styles.sheet,
            {
              height: dynamicSheetHeight,
              transform: [{ translateY: androidSheetTranslateY }],
            },
          ]}
        >
          <View style={styles.handle} />
          <View style={styles.header}>
            <View style={styles.headerSpacer} />
            <Text style={styles.title} maxFontSizeMultiplier={1.2}>
              Comments
            </Text>
            <Pressable style={styles.closeButton} onPress={onClose}>
              <CloseIcon />
            </Pressable>
          </View>

          <Text style={styles.subtitle} maxFontSizeMultiplier={1.2}>
            {commentTitle}
          </Text>

          {loading ? (
            <View style={styles.stateWrap}>
              <ActivityIndicator color={PREMIUM_BLUE} />
            </View>
          ) : error ? (
            <View style={styles.stateWrap}>
              <Text style={styles.errorText}>{error}</Text>
              <Pressable style={styles.retryButton} onPress={handleRefresh}>
                <Text style={styles.retryText}>Reload comments</Text>
              </Pressable>
            </View>
          ) : (
            <FlatList
              ref={commentsListRef}
              data={comments}
              keyExtractor={item => item.id}
              contentContainerStyle={[
                styles.commentsContent,
                {
                  paddingBottom:
                    insets.bottom +
                    (isCompactComposer ? 118 : 166) +
                    composerBottomOffset,
                },
              ]}
              showsVerticalScrollIndicator={false}
              refreshing={refreshing}
              onRefresh={handleRefresh}
              onEndReached={handleLoadMore}
              onEndReachedThreshold={0.35}
              keyboardShouldPersistTaps="handled"
              onScrollToIndexFailed={info => {
                setTimeout(() => {
                  commentsListRef.current?.scrollToIndex({
                    index: info.index,
                    animated: true,
                    viewPosition: 0.2,
                  });
                }, 240);
              }}
              renderItem={({ item }) => (
                <CommentRow
                  comment={item}
                  highlightedCommentId={highlightedCommentId}
                  replyState={replyThreads[item.id]}
                  currentUserId={resolvedProfile?.id}
                  currentFirebaseUid={firebaseUser?.uid}
                  currentUserEmail={currentUserEmail}
                  currentUserName={currentUserName}
                  canModeratePostComments={canModeratePostComments}
                  isBusy={commentId => Boolean(busyCommentIds[commentId])}
                  onReply={handleReply}
                  onToggleLike={handleToggleCommentLike}
                  onToggleReplies={handleToggleReplies}
                  onLoadMoreReplies={handleLoadMoreReplies}
                  onOpenMenu={handleOpenMenu}
                  onPressUser={handleOpenProfile}
                />
              )}
              ListEmptyComponent={
                <View style={styles.stateWrap}>
                  <Text style={styles.emptyTitle}>No comments yet</Text>
                  <Text style={styles.emptyText}>
                    Start the conversation.
                  </Text>
                </View>
              }
              ListFooterComponent={
                loadingMore ? (
                  <View style={styles.listFooterLoader}>
                    <ActivityIndicator
                      size="small"
                      color={Colors.text.secondary}
                    />
                  </View>
                ) : null
              }
            />
          )}

          <View
            style={[
              styles.composerWrap,
              {
                bottom: composerBottomOffset,
                paddingBottom: Math.max(insets.bottom, 12),
              },
            ]}
          >
            <MentionSuggestionList
              suggestions={mentionSuggestions}
              searching={mentionSearching}
              query={mentionQuery}
              onSelect={insertMention}
            />

            {editTarget ? (
              <View style={styles.replyBanner}>
                <Text style={styles.replyBannerText}>Editing comment</Text>
                <Pressable
                  style={styles.replyBannerActionButton}
                  onPress={handleCancelComposerMode}
                >
                  <Text style={styles.replyBannerAction}>Cancel</Text>
                </Pressable>
              </View>
            ) : replyTarget ? (
              <View style={styles.replyBanner}>
                <Text style={styles.replyBannerText}>
                  Replying to {replyTarget.name}
                </Text>
                <Pressable
                  style={styles.replyBannerActionButton}
                  onPress={handleCancelComposerMode}
                >
                  <Text style={styles.replyBannerAction}>Cancel</Text>
                </Pressable>
              </View>
            ) : null}

            <View style={styles.quickEmojiWrap}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.quickEmojiContent}
              >
                {COMMENT_QUICK_REACTIONS.slice(
                  0,
                  COMMENT_QUICK_REACTIONS.length,
                ).map(emoji => (
                  <Pressable
                    key={emoji}
                    onPress={() => handleQuickEmojiPress(emoji)}
                    style={({ pressed }) => [
                      styles.quickEmojiChip,
                      isCompactComposer ? styles.quickEmojiChipCompact : null,
                      pressed ? styles.quickEmojiChipPressed : null,
                    ]}
                  >
                    <Text
                      style={[
                        styles.quickEmojiText,
                        isCompactComposer ? styles.quickEmojiTextCompact : null,
                      ]}
                      maxFontSizeMultiplier={1.05}
                    >
                      {emoji}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>

            <View style={styles.composerRow}>
              <View style={styles.composerAvatarWrap}>
                <SocialAvatar
                  name={currentUserName}
                  uri={currentUserAvatar}
                  size={34}
                />
              </View>

              <View style={styles.inputShell}>
                <TextInput
                  value={composerText}
                  onChangeText={onComposerTextChange}
                  placeholder={
                    editTarget
                      ? 'Edit your comment...'
                      : replyTarget
                        ? `Reply to ${replyTarget.name}`
                        : 'Join the conversation...'
                  }
                  placeholderTextColor="rgba(255,255,255,0.34)"
                  multiline
                  blurOnSubmit={true}
                  onSubmitEditing={handleSubmit}
                  returnKeyType="send"
                  maxLength={1000}
                  style={styles.input}
                  maxFontSizeMultiplier={1.2}
                />
              </View>

              <Pressable
                disabled={!composerText.trim() || submitting}
                onPress={handleSubmit}
                style={[
                  styles.sendButton,
                  styles.sendButtonSpacing,
                  !composerText.trim() || submitting
                    ? styles.sendButtonDisabled
                    : null,
                ]}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color={Colors.text.primary} />
                ) : (
                  <SendIcon />
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </View>

      <Modal
        isVisible={Boolean(menuComment)}
        onBackdropPress={() => { setMenuComment(null); setMenuPosition(null); }}
        onBackButtonPress={() => { setMenuComment(null); setMenuPosition(null); }}
        style={styles.floatingActionModal}
        animationIn="fadeIn"
        animationOut="fadeOut"
        animationInTiming={150}
        animationOutTiming={150}
        backdropOpacity={0}
        useNativeDriver
      >
        {menuPosition ? (
          <View
            style={[
              styles.floatingMenu,
              {
                top: menuPosition.y - 12,
                right: windowWidth - (menuPosition.x + menuPosition.width) + 16,
              }
            ]}
          >
            <Pressable
              style={styles.floatingMenuCloseButton}
              onPress={() => { setMenuComment(null); setMenuPosition(null); }}
            >
              <XIcon size={16} color="#9ca3af" />
            </Pressable>
            {menuActions.showReplyAction ? (
              <Pressable
                style={styles.floatingMenuItem}
                testID="comment-action-reply"
                onPress={() => {
                  const activeComment = menuComment;
                  setMenuComment(null);
                  setMenuPosition(null);
                  if (activeComment) handleReply(activeComment);
                }}
              >
                <ReplyIcon size={18} color="#d1d5db" />
                <Text style={styles.floatingMenuItemText}>Reply</Text>
              </Pressable>
            ) : null}

            {menuActions.showEditAction ? (
              <Pressable
                style={styles.floatingMenuItem}
                testID="comment-action-edit"
                onPress={() => {
                  const activeComment = menuComment;
                  setMenuComment(null);
                  setMenuPosition(null);
                  if (activeComment) handleEdit(activeComment);
                }}
              >
                <EditIcon size={18} color="#d1d5db" />
                <Text style={styles.floatingMenuItemText}>Edit comment</Text>
              </Pressable>
            ) : null}

            {menuActions.showModerateAction ? (
              <Pressable
                style={styles.floatingMenuItem}
                testID="comment-action-pin"
                onPress={() => {
                  const activeComment = menuComment;
                  setMenuComment(null);
                  setMenuPosition(null);
                  if (activeComment) handleTogglePin(activeComment).catch(() => { });
                }}
              >
                <PinIcon size={18} color="#d1d5db" />
                <Text style={styles.floatingMenuItemText}>
                  {menuComment?.isPinned ? 'Unpin comment' : 'Pin comment'}
                </Text>
              </Pressable>
            ) : null}

            {menuActions.showDeleteAction ? (
              <Pressable
                style={styles.floatingMenuItemDanger}
                testID="comment-action-delete"
                onPress={() => {
                  const activeComment = menuComment;
                  setMenuComment(null);
                  setMenuPosition(null);
                  if (activeComment) handleDeleteComment(activeComment).catch(() => { });
                }}
              >
                <TrashIcon size={18} color="#fb7185" />
                <Text style={styles.floatingMenuItemDangerText}>Delete comment</Text>
              </Pressable>
            ) : null}

          </View>
        ) : null}
      </Modal>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modal: {
    justifyContent: 'flex-end',
    margin: 0,
  },
  actionModal: {
    justifyContent: 'center',
    margin: 0,
    paddingHorizontal: 32,
  },
  sheet: {
    backgroundColor: '#15171B',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderTopWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.28,
    shadowRadius: 18,
    elevation: 16,
  },
  handle: {
    alignSelf: 'center',
    width: 46,
    height: 3,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.30)',
    marginTop: 7,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.base,
    paddingTop: 10,
  },
  headerSpacer: {
    width: 36,
  },
  title: {
    flex: 1,
    textAlign: 'center',
    color: Colors.text.primary,
    fontSize: 16,
    fontWeight: Fonts.weight.semibold,
  },
  subtitle: {
    paddingHorizontal: Spacing.base,
    paddingTop: 4,
    paddingBottom: 4,
    color: Colors.text.secondary,
    fontSize: Fonts.size.sm,
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.055)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  commentsContent: {
    paddingHorizontal: Spacing.base,
    paddingTop: 0,
  },
  commentShell: {
    paddingVertical: 7,
  },
  replyShell: {
    paddingTop: 8,
    paddingBottom: 0,
  },
  commentRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  commentAvatarWrap: {
    marginTop: 2,
  },
  commentContent: {
    flex: 1,
    borderRadius: 14,
    marginLeft: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    backgroundColor: 'rgba(255,255,255,0.025)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.035)',
  },
  highlightedCommentContent: {
    backgroundColor: 'rgba(79,124,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(79,124,255,0.24)',
  },
  commentHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  commentHeaderActions: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: -2,
    marginLeft: 8,
  },
  commentHeaderCopy: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    flex: 1,
  },
  headerMetaItem: {
    marginRight: 6,
    marginBottom: 4,
  },
  commentAuthor: {
    color: Colors.text.primary,
    fontSize: Fonts.size.base,
    fontWeight: Fonts.weight.semibold,
  },
  commentTime: {
    color: Colors.text.secondary,
    fontSize: Fonts.size.sm,
  },
  metaPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 176, 73, 0.14)',
  },
  metaPillText: {
    color: Colors.accent.orange,
    fontSize: Fonts.size.sm,
    fontWeight: Fonts.weight.semibold,
  },
  metaPillMuted: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  metaPillMutedText: {
    color: Colors.text.secondary,
    fontSize: Fonts.size.sm,
    fontWeight: Fonts.weight.medium,
  },
  menuButton: {
    width: 26,
    height: 26,
    borderRadius: 13,
    marginLeft: 6,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.035)',
  },
  replyingToText: {
    marginTop: 4,
    color: PREMIUM_BLUE_LIGHT,
    fontSize: Fonts.size.xs,
    fontWeight: Fonts.weight.medium,
  },
  replyingToLink: {
    color: PREMIUM_BLUE,
    fontWeight: Fonts.weight.semibold,
  },
  commentText: {
    marginTop: 4,
    color: Colors.text.primary,
    fontSize: Fonts.size.base,
    lineHeight: 19,
  },
  mentionText: {
    color: PREMIUM_BLUE_LIGHT,
    fontWeight: Fonts.weight.semibold,
  },
  hiddenCommentText: {
    color: Colors.text.secondary,
  },
  deletedCommentText: {
    fontStyle: 'italic',
    color: Colors.text.secondary,
  },
  hiddenReasonText: {
    marginTop: 6,
    color: Colors.text.secondary,
    fontSize: Fonts.size.sm,
    lineHeight: 18,
  },
  commentFooterRow: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  commentFooterLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  commentFooterAction: {
    marginRight: 12,
    marginBottom: 4,
  },
  commentActionText: {
    color: Colors.text.secondary,
    fontSize: Fonts.size.sm,
    fontWeight: Fonts.weight.semibold,
  },
  commentLikeButtonTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 24,
    minWidth: 26,
    paddingHorizontal: 6,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.035)',
  },
  commentLikeButtonTopActive: {
    backgroundColor: 'rgba(255,59,92,0.10)',
  },
  commentLikeCount: {
    color: Colors.text.secondary,
    fontSize: Fonts.size.xs,
    marginLeft: 3,
    minWidth: 12,
    textAlign: 'right',
  },
  repliesWrap: {
    marginTop: 8,
    marginLeft: 4,
    paddingLeft: 12,
    borderLeftWidth: 1,
    borderLeftColor: 'rgba(255,255,255,0.08)',
  },
  inlineLoader: {
    marginTop: 8,
    alignItems: 'flex-start',
  },
  inlineActionButton: {
    alignSelf: 'flex-start',
    marginTop: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  inlineActionButtonText: {
    color: Colors.text.primary,
    fontSize: Fonts.size.sm,
    fontWeight: Fonts.weight.semibold,
  },
  moreRepliesButton: {
    marginTop: 8,
    alignSelf: 'flex-start',
    paddingVertical: 2,
  },
  moreRepliesText: {
    color: Colors.text.secondary,
    fontSize: Fonts.size.sm,
    fontWeight: Fonts.weight.semibold,
  },
  composerWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    overflow: 'visible',
    paddingTop: 8,
    paddingHorizontal: Spacing.base,
    backgroundColor: 'rgba(18,20,25,0.99)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.10)',
  },
  quickEmojiWrap: {
    marginBottom: 7,
  },
  quickEmojiContent: {
    paddingRight: 8,
  },
  quickEmojiChip: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
  },
  quickEmojiChipCompact: {
    width: 29,
    height: 29,
    borderRadius: 14.5,
  },
  quickEmojiChipPressed: {
    backgroundColor: 'rgba(79,124,255,0.14)',
    borderColor: 'rgba(79,124,255,0.28)',
  },
  quickEmojiText: {
    fontSize: 18,
  },
  quickEmojiTextCompact: {
    fontSize: 16,
  },
  replyBanner: {
    marginBottom: 7,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
    backgroundColor: 'rgba(79,124,255,0.12)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: 'rgba(79,124,255,0.18)',
  },
  replyBannerText: {
    flex: 1,
    color: Colors.text.primary,
    fontSize: Fonts.size.sm,
    fontWeight: Fonts.weight.medium,
  },
  replyBannerAction: {
    color: PREMIUM_BLUE_LIGHT,
    fontWeight: Fonts.weight.semibold,
  },
  replyBannerActionButton: {
    marginLeft: 12,
  },
  composerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  composerAvatarWrap: {
    marginRight: 8,
  },
  inputShell: {
    flex: 1,
    minHeight: 40,
    maxHeight: 86,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 6,
    backgroundColor: 'rgba(255,255,255,0.055)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    justifyContent: 'center',
  },
  input: {
    color: Colors.text.primary,
    fontSize: Fonts.size.base,
    lineHeight: 19,
    maxHeight: 70,
    paddingTop: 0,
    paddingBottom: 0,
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: PREMIUM_BLUE,
    shadowColor: PREMIUM_BLUE_DARK,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.22,
    shadowRadius: 10,
    elevation: 6,
  },
  sendButtonSpacing: {
    marginLeft: 8,
  },
  sendButtonDisabled: {
    opacity: 0.45,
  },
  stateWrap: {
    flex: 1,
    minHeight: 240,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  emptyTitle: {
    color: Colors.text.primary,
    fontSize: Fonts.size.lg,
    fontWeight: Fonts.weight.semibold,
  },
  emptyText: {
    marginTop: 10,
    color: Colors.text.secondary,
    fontSize: Fonts.size.base,
    textAlign: 'center',
    lineHeight: 21,
  },
  errorText: {
    color: Colors.text.primary,
    fontSize: Fonts.size.base,
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 14,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: PREMIUM_BLUE,
  },
  retryText: {
    color: Colors.text.primary,
    fontWeight: Fonts.weight.semibold,
  },
  listFooterLoader: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  floatingActionModal: {
    margin: 0,
    justifyContent: 'flex-start',
  },
  floatingMenu: {
    position: 'absolute',
    width: 180,
    borderRadius: 16,
    backgroundColor: 'rgba(24, 26, 32, 0.95)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 24,
  },
  floatingMenuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  floatingMenuItemDanger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: 'rgba(239, 68, 68, 0.05)',
  },
  floatingMenuItemText: {
    color: '#f3f4f6',
    fontSize: 14,
    fontWeight: '500',
  },
  floatingMenuItemDangerText: {
    color: '#fb7185',
    fontSize: 14,
    fontWeight: '600',
  },
  floatingMenuItemCancelText: {
    color: '#d1d5db',
    fontSize: 14,
    fontWeight: '500',
  },
  floatingMenuCloseButton: {
    position: 'absolute',
    top: 6,
    right: 6,
    zIndex: 10,
    padding: 4,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 12,
  },
});