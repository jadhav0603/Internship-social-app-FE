import auth from '@react-native-firebase/auth';
import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Modal from 'react-native-modal';
import Svg, {Path} from 'react-native-svg';
import {socialApi} from '../../api/socialApi';
import {getCachedProfile} from '../../services/profile';
import {Colors} from '../../theme/colors';
import {Fonts} from '../../theme/fonts';
import {Spacing} from '../../theme/spacing';
import {CommentItem, Post} from '../../types';
import {
  formatCompactCount,
  formatRelativeTime,
} from '../../utils/socialFormatters';
import {SocialAvatar} from './SocialAvatar';

type PostCommentsModalProps = {
  visible: boolean;
  post: Post | null;
  onClose: () => void;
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
  isReply?: boolean;
  replyState?: ReplyThreadState;
  isHiddenExpanded: (commentId: string) => boolean;
  isBusy: (commentId: string) => boolean;
  onReply: (comment: CommentItem) => void;
  onToggleLike: (comment: CommentItem) => void;
  onToggleReplies: (comment: CommentItem) => void;
  onLoadMoreReplies: (commentId: string) => void;
  onOpenMenu: (comment: CommentItem) => void;
  onToggleHiddenPreview: (commentId: string) => void;
};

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

const HeartIcon: React.FC<{filled: boolean}> = ({filled}) => (
  <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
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

const MoreIcon = () => (
  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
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

const insertCommentAfterPinned = (items: CommentItem[], nextComment: CommentItem) => {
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

const CommentRow: React.FC<CommentRowProps> = ({
  comment,
  isReply = false,
  replyState,
  isHiddenExpanded,
  isBusy,
  onReply,
  onToggleLike,
  onToggleReplies,
  onLoadMoreReplies,
  onOpenMenu,
  onToggleHiddenPreview,
}) => {
  const hiddenExpanded = isHiddenExpanded(comment.id);
  const hiddenText = comment.originalText || comment.text;
  const visibleText =
    comment.isHidden && !hiddenExpanded ? 'Comment hidden by post owner' : hiddenText;
  const timeLabel = formatRelativeTime(comment.createdAt);
  const hasMenu =
    comment.permissions.canDelete || comment.permissions.canModerate || comment.permissions.canEdit;

  return (
    <View style={[styles.commentShell, isReply ? styles.replyShell : null]}>
      <View style={styles.commentRow}>
        <SocialAvatar
          name={comment.author?.displayName || 'User'}
          uri={comment.author?.photoURL}
          size={isReply ? 34 : 42}
        />

        <View style={styles.commentContent}>
          <View style={styles.commentHeaderRow}>
            <View style={styles.commentHeaderCopy}>
              <Text style={styles.commentAuthor}>
                {comment.author?.displayName || 'User'}
              </Text>
              {timeLabel ? <Text style={styles.commentTime}>{timeLabel}</Text> : null}
              {comment.isPinned && !isReply ? (
                <View style={styles.metaPill}>
                  <Text style={styles.metaPillText}>Pinned</Text>
                </View>
              ) : null}
              {comment.isEdited ? (
                <View style={styles.metaPillMuted}>
                  <Text style={styles.metaPillMutedText}>Edited</Text>
                </View>
              ) : null}
            </View>

            {hasMenu ? (
              <Pressable style={styles.menuButton} onPress={() => onOpenMenu(comment)}>
                <MoreIcon />
              </Pressable>
            ) : null}
          </View>

          {comment.replyingTo?.user?.displayName ? (
            <Text style={styles.replyingToText}>
              Replying to {comment.replyingTo.user.displayName}
            </Text>
          ) : null}

          <Text
            style={[
              styles.commentText,
              comment.isHidden && !hiddenExpanded ? styles.hiddenCommentText : null,
              comment.isDeleted ? styles.deletedCommentText : null,
            ]}>
            {visibleText}
          </Text>

          {comment.isHidden ? (
            <Pressable
              onPress={() => onToggleHiddenPreview(comment.id)}
              style={styles.inlineActionButton}>
              <Text style={styles.inlineActionButtonText}>
                {hiddenExpanded ? 'Hide comment' : 'Show comment'}
              </Text>
            </Pressable>
          ) : null}

          {!!comment.hiddenReason && comment.isHidden && hiddenExpanded ? (
            <Text style={styles.hiddenReasonText}>{comment.hiddenReason}</Text>
          ) : null}

          <View style={styles.commentFooterRow}>
            <View style={styles.commentFooterLeft}>
              {comment.permissions.canReply ? (
                <Pressable onPress={() => onReply(comment)}>
                  <Text style={styles.commentActionText}>Reply</Text>
                </Pressable>
              ) : null}

              {!isReply && comment.repliesCount > 0 ? (
                <Pressable onPress={() => onToggleReplies(comment)}>
                  <Text style={styles.commentActionText}>
                    {replyState?.loaded && replyState.items.length > 0
                      ? 'Hide replies'
                      : `View ${comment.repliesCount} repl${comment.repliesCount === 1 ? 'y' : 'ies'}`}
                  </Text>
                </Pressable>
              ) : null}
            </View>

            <Pressable
              disabled={isBusy(comment.id)}
              onPress={() => onToggleLike(comment)}
              style={styles.commentLikeButton}>
              <HeartIcon filled={comment.isLiked} />
              {comment.likesCount > 0 ? (
                <Text style={styles.commentLikeCount}>
                  {formatCompactCount(comment.likesCount)}
                </Text>
              ) : null}
            </Pressable>
          </View>

          {!isReply && replyState?.loaded && replyState.items.length > 0 ? (
            <View style={styles.repliesWrap}>
              {replyState.items.map(reply => (
                <CommentRow
                  key={reply.id}
                  comment={reply}
                  isReply
                  isHiddenExpanded={isHiddenExpanded}
                  isBusy={isBusy}
                  onReply={onReply}
                  onToggleLike={onToggleLike}
                  onToggleReplies={onToggleReplies}
                  onLoadMoreReplies={onLoadMoreReplies}
                  onOpenMenu={onOpenMenu}
                  onToggleHiddenPreview={onToggleHiddenPreview}
                />
              ))}

              {replyState.hasMore ? (
                <Pressable
                  disabled={replyState.loadingMore}
                  onPress={() => onLoadMoreReplies(comment.id)}
                  style={styles.moreRepliesButton}>
                  {replyState.loadingMore ? (
                    <ActivityIndicator size="small" color={Colors.text.secondary} />
                  ) : (
                    <Text style={styles.moreRepliesText}>Load more replies</Text>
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
            <Pressable onPress={() => onToggleReplies(comment)} style={styles.inlineActionButton}>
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
  onClose,
  onPostUpdate,
}) => {
  const insets = useSafeAreaInsets();
  const cachedProfile = getCachedProfile();
  const firebaseUser = auth().currentUser;
  const postId = post?.id;
  const currentUserName =
    cachedProfile?.displayName ||
    firebaseUser?.displayName ||
    firebaseUser?.email?.split('@')[0] ||
    'You';
  const currentUserAvatar =
    cachedProfile?.profileImage ||
    cachedProfile?.photoURL ||
    firebaseUser?.photoURL ||
    '';

  const [comments, setComments] = useState<CommentItem[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [replyThreads, setReplyThreads] = useState<Record<string, ReplyThreadState>>({});
  const [expandedHiddenComments, setExpandedHiddenComments] = useState<Record<string, boolean>>({});
  const [busyCommentIds, setBusyCommentIds] = useState<Record<string, boolean>>({});
  const [composerText, setComposerText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [replyTarget, setReplyTarget] = useState<ReplyTargetState | null>(null);
  const [menuComment, setMenuComment] = useState<CommentItem | null>(null);

  const markBusy = useCallback((commentId: string, busy: boolean) => {
    setBusyCommentIds(current => {
      if (busy) {
        return {
          ...current,
          [commentId]: true,
        };
      }

      const next = {...current};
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
    (parentId: string, commentId: string, updater: (comment: CommentItem) => CommentItem) => {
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
                  nextComment => !current.some(existingComment => existingComment.id === nextComment.id),
                ),
              ]
            : response.items,
        );
        setPage(response.page);
        setHasMore(response.hasMore);
      } catch (nextError) {
        setError(nextError instanceof Error ? nextError.message : 'Unable to load comments.');
      } finally {
        setLoading(false);
        setLoadingMore(false);
        setRefreshing(false);
      }
    },
    [postId],
  );

  const loadReplies = useCallback(
    async (commentId: string, nextPage: number, append: boolean) => {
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
        const response = await socialApi.getCommentReplies(commentId, nextPage, 10);
        setReplyThreads(current => {
          const thread = current[commentId] || createEmptyReplyState();

          return {
            ...current,
            [commentId]: {
              items: append
                ? [
                    ...thread.items,
                    ...response.items.filter(
                      nextReply => !thread.items.some(existingReply => existingReply.id === nextReply.id),
                    ),
                  ]
                : response.items,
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
            error: nextError instanceof Error ? nextError.message : 'Unable to load replies.',
          },
        }));
      }
    },
    [patchTopLevelComment],
  );

  useEffect(() => {
    if (!visible || !postId) {
      setMenuComment(null);
      return;
    }

    setComposerText('');
    setReplyTarget(null);
    setReplyThreads({});
    setExpandedHiddenComments({});
    setBusyCommentIds({});
    loadComments(1, 'replace').catch(() => {});
  }, [loadComments, postId, visible]);

  const handleRefresh = useCallback(() => {
    loadComments(1, 'refresh').catch(() => {});
  }, [loadComments]);

  const handleLoadMore = useCallback(() => {
    if (!hasMore || loadingMore) {
      return;
    }

    loadComments(page + 1, 'append').catch(() => {});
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

      loadReplies(comment.id, 1, false).catch(() => {});
    },
    [loadReplies, replyThreads],
  );

  const handleLoadMoreReplies = useCallback(
    (commentId: string) => {
      const thread = replyThreads[commentId];

      if (!thread || !thread.hasMore || thread.loadingMore) {
        return;
      }

      loadReplies(commentId, thread.page + 1, true).catch(() => {});
    },
    [loadReplies, replyThreads],
  );

  const handleToggleHiddenPreview = useCallback((commentId: string) => {
    setExpandedHiddenComments(current => ({
      ...current,
      [commentId]: !current[commentId],
    }));
  }, []);

  const handleReply = useCallback((comment: CommentItem) => {
    setReplyTarget({
      id: comment.id,
      parentId: comment.parentId || comment.id,
      name: comment.author?.displayName || 'User',
    });
  }, []);

  const handleToggleCommentLike = useCallback(
    async (comment: CommentItem) => {
      markBusy(comment.id, true);

      const applyLikeState = (targetComment: CommentItem, isLiked: boolean, likesCount: number) => ({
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
        onPostUpdate(comment.postId, currentPost => ({
          ...currentPost,
          commentsCount: clampCount(currentPost.commentsCount - 1),
        }));

        if (comment.parentId) {
          patchReplyThreadComment(comment.parentId, comment.id, currentComment => ({
            ...currentComment,
            isDeleted: true,
            text: 'Comment deleted.',
            isPinned: false,
            permissions: {
              ...currentComment.permissions,
              canEdit: false,
              canReply: false,
            },
          }));
          patchTopLevelComment(comment.parentId, currentComment => ({
            ...currentComment,
            repliesCount: clampCount(currentComment.repliesCount - 1),
          }));
        } else {
          patchTopLevelComment(comment.id, currentComment => ({
            ...currentComment,
            isDeleted: true,
            text: 'Comment deleted.',
            isPinned: false,
            permissions: {
              ...currentComment.permissions,
              canEdit: false,
              canReply: false,
            },
          }));
        }
      } catch (actionError) {
        Alert.alert(
          'Unable to delete comment',
          actionError instanceof Error ? actionError.message : 'Please try again.',
        );
      } finally {
        markBusy(comment.id, false);
      }
    },
    [markBusy, onPostUpdate, patchReplyThreadComment, patchTopLevelComment],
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
          actionError instanceof Error ? actionError.message : 'Please try again.',
        );
      } finally {
        markBusy(comment.id, false);
      }
    },
    [loadComments, markBusy],
  );

  const handleToggleHide = useCallback(
    async (comment: CommentItem) => {
      markBusy(comment.id, true);

      try {
        await socialApi.hideComment(
          comment.id,
          !comment.isHidden,
          comment.isHidden ? '' : 'Hidden by post owner.',
        );
        await loadComments(1, 'replace');
      } catch (actionError) {
        Alert.alert(
          'Unable to update visibility',
          actionError instanceof Error ? actionError.message : 'Please try again.',
        );
      } finally {
        markBusy(comment.id, false);
      }
    },
    [loadComments, markBusy],
  );

  const handleOpenMenu = useCallback(
    (comment: CommentItem) => {
      setMenuComment(comment);
    },
    [],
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
      if (replyTarget) {
        const response = await socialApi.replyToComment(replyTarget.id, trimmedText);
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
        const response = await socialApi.createPostComment(post.id, trimmedText);
        const nextComment = response.comment;

        onPostUpdate(post.id, currentPost => ({
          ...currentPost,
          commentsCount: currentPost.commentsCount + 1,
        }));

        setComments(current => insertCommentAfterPinned(current, nextComment));
      }

      setComposerText('');
      setReplyTarget(null);
    } catch (actionError) {
      Alert.alert(
        'Unable to add comment',
        actionError instanceof Error ? actionError.message : 'Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  }, [
    composerText,
    onPostUpdate,
    patchTopLevelComment,
    post,
    replyTarget,
    submitting,
  ]);

  const commentTitle = useMemo(() => {
    const count = post?.commentsCount || comments.length;
    return `${formatCompactCount(count)} comment${count === 1 ? '' : 's'}`;
  }, [comments.length, post?.commentsCount]);

  return (
    <Modal
      isVisible={visible}
      onBackdropPress={onClose}
      onBackButtonPress={onClose}
      swipeDirection="down"
      onSwipeComplete={onClose}
      style={styles.modal}
      propagateSwipe
      avoidKeyboard>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardWrap}>
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <View style={styles.headerSpacer} />
            <Text style={styles.title}>Comments</Text>
            <Pressable style={styles.closeButton} onPress={onClose}>
              <CloseIcon />
            </Pressable>
          </View>

          <Text style={styles.subtitle}>{commentTitle}</Text>

          {loading ? (
            <View style={styles.stateWrap}>
              <ActivityIndicator color={Colors.accent.pink} />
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
              data={comments}
              keyExtractor={item => item.id}
              contentContainerStyle={[
                styles.commentsContent,
                {
                  paddingBottom: insets.bottom + 132,
                },
              ]}
              showsVerticalScrollIndicator={false}
              refreshing={refreshing}
              onRefresh={handleRefresh}
              onEndReached={handleLoadMore}
              onEndReachedThreshold={0.35}
              keyboardShouldPersistTaps="handled"
              renderItem={({item}) => (
                <CommentRow
                  comment={item}
                  replyState={replyThreads[item.id]}
                  isHiddenExpanded={commentId => Boolean(expandedHiddenComments[commentId])}
                  isBusy={commentId => Boolean(busyCommentIds[commentId])}
                  onReply={handleReply}
                  onToggleLike={handleToggleCommentLike}
                  onToggleReplies={handleToggleReplies}
                  onLoadMoreReplies={handleLoadMoreReplies}
                  onOpenMenu={handleOpenMenu}
                  onToggleHiddenPreview={handleToggleHiddenPreview}
                />
              )}
              ListEmptyComponent={
                <View style={styles.stateWrap}>
                  <Text style={styles.emptyTitle}>No comments yet</Text>
                  <Text style={styles.emptyText}>
                    Start the conversation and make this post feel alive.
                  </Text>
                </View>
              }
              ListFooterComponent={
                loadingMore ? (
                  <View style={styles.listFooterLoader}>
                    <ActivityIndicator size="small" color={Colors.text.secondary} />
                  </View>
                ) : null
              }
            />
          )}

          <View style={[styles.composerWrap, {paddingBottom: Math.max(insets.bottom, 12)}]}>
            {replyTarget ? (
              <View style={styles.replyBanner}>
                <Text style={styles.replyBannerText}>Replying to {replyTarget.name}</Text>
                <Pressable onPress={() => setReplyTarget(null)}>
                  <Text style={styles.replyBannerAction}>Cancel</Text>
                </Pressable>
              </View>
            ) : null}

            <View style={styles.composerRow}>
              <SocialAvatar name={currentUserName} uri={currentUserAvatar} size={38} />

              <View style={styles.inputShell}>
                <TextInput
                  value={composerText}
                  onChangeText={setComposerText}
                  placeholder={replyTarget ? `Reply to ${replyTarget.name}` : 'Join the conversation...'}
                  placeholderTextColor="rgba(255,255,255,0.34)"
                  multiline
                  maxLength={1000}
                  style={styles.input}
                />
              </View>

              <Pressable
                disabled={!composerText.trim() || submitting}
                onPress={handleSubmit}
                style={[
                  styles.sendButton,
                  !composerText.trim() || submitting ? styles.sendButtonDisabled : null,
                ]}>
                {submitting ? (
                  <ActivityIndicator size="small" color={Colors.text.primary} />
                ) : (
                  <SendIcon />
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>

      <Modal
        isVisible={Boolean(menuComment)}
        onBackdropPress={() => setMenuComment(null)}
        onBackButtonPress={() => setMenuComment(null)}
        style={styles.actionModal}
        propagateSwipe>
        <View style={styles.actionSheet}>
          <Text style={styles.actionTitle}>Comment actions</Text>

          {menuComment?.permissions.canModerate && !menuComment.parentId ? (
            <Pressable
              style={styles.actionSheetButton}
              onPress={() => {
                const activeComment = menuComment;
                setMenuComment(null);
                if (activeComment) {
                  handleTogglePin(activeComment).catch(() => {});
                }
              }}>
              <Text style={styles.actionSheetButtonText}>
                {menuComment.isPinned ? 'Unpin comment' : 'Pin comment'}
              </Text>
            </Pressable>
          ) : null}

          {menuComment?.permissions.canModerate ? (
            <Pressable
              style={styles.actionSheetButton}
              onPress={() => {
                const activeComment = menuComment;
                setMenuComment(null);
                if (activeComment) {
                  handleToggleHide(activeComment).catch(() => {});
                }
              }}>
              <Text style={styles.actionSheetButtonText}>
                {menuComment.isHidden ? 'Show comment to everyone' : 'Hide comment'}
              </Text>
            </Pressable>
          ) : null}

          {menuComment?.permissions.canDelete ? (
            <Pressable
              style={[styles.actionSheetButton, styles.actionSheetButtonDanger]}
              onPress={() => {
                const activeComment = menuComment;
                setMenuComment(null);
                if (!activeComment) {
                  return;
                }

                Alert.alert(
                  'Delete comment',
                  'This action cannot be undone.',
                  [
                    {text: 'Cancel', style: 'cancel'},
                    {
                      text: 'Delete',
                      style: 'destructive',
                      onPress: () => {
                        handleDeleteComment(activeComment).catch(() => {});
                      },
                    },
                  ],
                );
              }}>
              <Text style={styles.actionSheetButtonDangerText}>Delete comment</Text>
            </Pressable>
          ) : null}

          <Pressable style={styles.actionSheetCancel} onPress={() => setMenuComment(null)}>
            <Text style={styles.actionSheetCancelText}>Cancel</Text>
          </Pressable>
        </View>
      </Modal>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modal: {
    justifyContent: 'flex-end',
    margin: 0,
  },
  keyboardWrap: {
    justifyContent: 'flex-end',
  },
  actionModal: {
    justifyContent: 'flex-end',
    margin: 0,
    paddingHorizontal: 12,
    paddingBottom: 18,
  },
  sheet: {
    height: '86%',
    backgroundColor: '#17191D',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    borderTopWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  handle: {
    alignSelf: 'center',
    width: 52,
    height: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.18)',
    marginTop: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.base,
    paddingTop: 14,
  },
  headerSpacer: {
    width: 36,
  },
  title: {
    flex: 1,
    textAlign: 'center',
    color: Colors.text.primary,
    fontSize: 18,
    fontWeight: Fonts.weight.semibold,
  },
  subtitle: {
    paddingHorizontal: Spacing.base,
    paddingTop: 10,
    paddingBottom: 8,
    color: Colors.text.secondary,
    fontSize: Fonts.size.base,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  commentsContent: {
    paddingHorizontal: Spacing.base,
    paddingTop: 4,
  },
  commentShell: {
    paddingVertical: 12,
  },
  replyShell: {
    paddingTop: 12,
    paddingBottom: 0,
  },
  commentRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  commentContent: {
    flex: 1,
  },
  commentHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  commentHeaderCopy: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    columnGap: 8,
    rowGap: 6,
    flex: 1,
  },
  commentAuthor: {
    color: Colors.text.primary,
    fontSize: Fonts.size.lg,
    fontWeight: Fonts.weight.semibold,
  },
  commentTime: {
    color: Colors.text.secondary,
    fontSize: Fonts.size.base,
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
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  replyingToText: {
    marginTop: 6,
    color: Colors.accent.purpleLight,
    fontSize: Fonts.size.sm,
    fontWeight: Fonts.weight.medium,
  },
  commentText: {
    marginTop: 6,
    color: Colors.text.primary,
    fontSize: Fonts.size.lg,
    lineHeight: 24,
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
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  commentFooterLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 16,
  },
  commentActionText: {
    color: Colors.text.secondary,
    fontSize: Fonts.size.base,
    fontWeight: Fonts.weight.semibold,
  },
  commentLikeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  commentLikeCount: {
    color: Colors.text.secondary,
    fontSize: Fonts.size.base,
    minWidth: 18,
    textAlign: 'right',
  },
  repliesWrap: {
    marginTop: 10,
    marginLeft: 6,
    paddingLeft: 14,
    borderLeftWidth: 1,
    borderLeftColor: 'rgba(255,255,255,0.08)',
  },
  inlineLoader: {
    marginTop: 10,
    alignItems: 'flex-start',
  },
  inlineActionButton: {
    alignSelf: 'flex-start',
    marginTop: 8,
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
    marginTop: 10,
    alignSelf: 'flex-start',
    paddingVertical: 4,
  },
  moreRepliesText: {
    color: Colors.text.secondary,
    fontSize: Fonts.size.base,
    fontWeight: Fonts.weight.semibold,
  },
  composerWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingTop: 10,
    paddingHorizontal: Spacing.base,
    backgroundColor: 'rgba(23,25,29,0.98)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.08)',
  },
  replyBanner: {
    marginBottom: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
    backgroundColor: 'rgba(123,97,255,0.12)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  replyBannerText: {
    flex: 1,
    color: Colors.text.primary,
    fontSize: Fonts.size.base,
    fontWeight: Fonts.weight.medium,
  },
  replyBannerAction: {
    color: Colors.accent.pinkLight,
    fontWeight: Fonts.weight.semibold,
  },
  composerRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
  },
  inputShell: {
    flex: 1,
    minHeight: 52,
    maxHeight: 120,
    borderRadius: 26,
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  input: {
    color: Colors.text.primary,
    fontSize: Fonts.size.lg,
    lineHeight: 22,
    maxHeight: 96,
  },
  sendButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.accent.purple,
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
    gap: 10,
  },
  emptyTitle: {
    color: Colors.text.primary,
    fontSize: Fonts.size.lg,
    fontWeight: Fonts.weight.semibold,
  },
  emptyText: {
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
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: Colors.accent.purple,
  },
  retryText: {
    color: Colors.text.primary,
    fontWeight: Fonts.weight.semibold,
  },
  listFooterLoader: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  actionSheet: {
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 12,
    backgroundColor: '#1B1E23',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    gap: 10,
  },
  actionTitle: {
    color: Colors.text.secondary,
    fontSize: Fonts.size.base,
    textAlign: 'center',
    marginBottom: 4,
  },
  actionSheetButton: {
    minHeight: 54,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  actionSheetButtonDanger: {
    backgroundColor: 'rgba(255,59,48,0.12)',
  },
  actionSheetButtonText: {
    color: Colors.text.primary,
    fontSize: Fonts.size.lg,
    fontWeight: Fonts.weight.semibold,
  },
  actionSheetButtonDangerText: {
    color: '#FF8B84',
    fontSize: Fonts.size.lg,
    fontWeight: Fonts.weight.semibold,
  },
  actionSheetCancel: {
    minHeight: 52,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  actionSheetCancelText: {
    color: Colors.text.primary,
    fontSize: Fonts.size.lg,
    fontWeight: Fonts.weight.semibold,
  },
});
