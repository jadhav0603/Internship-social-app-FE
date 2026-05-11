import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Modal from 'react-native-modal';
import Svg, {Path} from 'react-native-svg';
import {socialApi} from '../../api/socialApi';
import {Colors} from '../../theme/colors';
import {Fonts} from '../../theme/fonts';
import {Spacing} from '../../theme/spacing';
import {LikeItem, LikeUserPreview, Post} from '../../types';
import {formatCompactCount} from '../../utils/socialFormatters';
import {SocialAvatar} from './SocialAvatar';

type PostLikesModalProps = {
  visible: boolean;
  post: Post | null;
  onClose: () => void;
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

const EmptyHeartIcon = () => (
  <Svg width={30} height={30} viewBox="0 0 24 24" fill="none">
    <Path
      d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"
      stroke={Colors.text.secondary}
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const toPreviewUsers = (items: LikeItem[], likedUsers: LikeUserPreview[]) => {
  if (items.length > 0) {
    return items
      .map(item =>
        item.user
          ? {
              id: item.user.id || item.userId,
              name: item.user.displayName || item.user.email || 'User',
              photoURL: item.user.photoURL,
            }
          : {
              id: item.userId,
              name: 'User',
            },
      )
      .filter(user => Boolean(user.id));
  }

  return likedUsers;
};

export const PostLikesModal: React.FC<PostLikesModalProps> = ({
  visible,
  post,
  onClose,
}) => {
  const [users, setUsers] = useState<LikeUserPreview[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadLikes = useCallback(
    async (nextPage: number, append: boolean) => {
      if (!post) {
        return;
      }

      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
        setError(null);
      }

      try {
        const response = await socialApi.getPostLikes(post.id, nextPage, 30);
        const nextUsers = toPreviewUsers(response.items, response.likedUsers);

        setUsers(current =>
          append
            ? [
                ...current,
                ...nextUsers.filter(
                  nextUser => !current.some(existingUser => existingUser.id === nextUser.id),
                ),
              ]
            : nextUsers,
        );
        setPage(response.page);
        setHasMore(response.hasMore);
        setTotal(response.likeSummary.totalLikes || response.total);
      } catch (nextError) {
        setError(nextError instanceof Error ? nextError.message : 'Unable to load likes.');
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [post],
  );

  useEffect(() => {
    if (!visible || !post) {
      setUsers([]);
      setPage(1);
      setHasMore(false);
      setTotal(0);
      setError(null);
      return;
    }

    loadLikes(1, false).catch(() => {});
  }, [loadLikes, post, visible]);

  const handleLoadMore = useCallback(() => {
    if (!hasMore || loadingMore || !post) {
      return;
    }

    loadLikes(page + 1, true).catch(() => {});
  }, [hasMore, loadLikes, loadingMore, page, post]);

  const title = useMemo(() => {
    if (!post) {
      return 'Likes';
    }

    const count = total || post.likesCount;
    return `${formatCompactCount(count)} like${count === 1 ? '' : 's'}`;
  }, [post, total]);

  return (
    <Modal
      isVisible={visible}
      onBackdropPress={onClose}
      onBackButtonPress={onClose}
      swipeDirection="down"
      onSwipeComplete={onClose}
      style={styles.modal}
      propagateSwipe>
      <View style={styles.sheet}>
        <View style={styles.handle} />
        <View style={styles.header}>
          <View style={styles.headerSpacer} />
          <Text style={styles.title}>{title}</Text>
          <Pressable style={styles.closeButton} onPress={onClose}>
            <CloseIcon />
          </Pressable>
        </View>

        {loading ? (
          <View style={styles.stateWrap}>
            <ActivityIndicator color={Colors.accent.pink} />
          </View>
        ) : error ? (
          <View style={styles.stateWrap}>
            <Text style={styles.errorText}>{error}</Text>
            <Pressable style={styles.retryButton} onPress={() => loadLikes(1, false)}>
              <Text style={styles.retryText}>Try again</Text>
            </Pressable>
          </View>
        ) : users.length === 0 ? (
          <View style={styles.stateWrap}>
            <EmptyHeartIcon />
            <Text style={styles.emptyTitle}>No likes yet</Text>
            <Text style={styles.emptyText}>Be the first one to appreciate this post.</Text>
          </View>
        ) : (
          <FlatList
            data={users}
            keyExtractor={item => item.id}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            renderItem={({item}) => (
              <View style={styles.userRow}>
                <SocialAvatar name={item.name} uri={item.photoURL} size={46} />
                <View style={styles.userCopy}>
                  <Text style={styles.userName}>{item.name}</Text>
                  <Text style={styles.userMeta}>Liked this post</Text>
                </View>
              </View>
            )}
            ListFooterComponent={
              hasMore ? (
                <Pressable
                  disabled={loadingMore}
                  onPress={handleLoadMore}
                  style={styles.loadMoreButton}>
                  {loadingMore ? (
                    <ActivityIndicator color={Colors.text.primary} size="small" />
                  ) : (
                    <Text style={styles.loadMoreText}>Load more</Text>
                  )}
                </Pressable>
              ) : null
            }
          />
        )}
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modal: {
    justifyContent: 'flex-end',
    margin: 0,
  },
  sheet: {
    minHeight: '45%',
    maxHeight: '75%',
    backgroundColor: '#17191D',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: Spacing.base,
    paddingBottom: Spacing.xl,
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
    paddingTop: 18,
    paddingBottom: 14,
  },
  headerSpacer: {
    width: 36,
  },
  title: {
    flex: 1,
    textAlign: 'center',
    color: Colors.text.primary,
    fontSize: Fonts.size.xl,
    fontWeight: Fonts.weight.semibold,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  listContent: {
    paddingTop: 8,
    paddingBottom: 12,
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  userCopy: {
    flex: 1,
    gap: 4,
  },
  userName: {
    color: Colors.text.primary,
    fontSize: Fonts.size.lg,
    fontWeight: Fonts.weight.semibold,
  },
  userMeta: {
    color: Colors.text.secondary,
    fontSize: Fonts.size.base,
  },
  stateWrap: {
    minHeight: 240,
    alignItems: 'center',
    justifyContent: 'center',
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
  loadMoreButton: {
    marginTop: 14,
    alignSelf: 'center',
    minWidth: 120,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  loadMoreText: {
    color: Colors.text.primary,
    fontWeight: Fonts.weight.semibold,
  },
});
