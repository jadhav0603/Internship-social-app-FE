import auth from '@react-native-firebase/auth';
import {
  useNavigation,
  useRoute,
  type RouteProp,
} from '@react-navigation/native';
import { type NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Modal from 'react-native-modal';
import { ShareContentModal } from '../../components/common/ShareContentModal';
import { PostCommentsModal } from '../../components/feed/PostCommentsModal';
import { PostFeedList } from '../../components/feed/PostFeedList';
import { PostLikesModal } from '../../components/feed/PostLikesModal';
import { postsApi } from '../../api/postsApi';
import { usePostResultsFeed } from '../../hooks/usePostResultsFeed';
import { type RootStackParamList } from '../../navigation/RootNavigator';
import { type PostFeedSourceConfig } from '../../navigation/routeParams';
import { getCachedProfile, setCachedProfile } from '../../services/profile';
import { showAlert } from '../../components/common/ThemedAlert';
import { type Post } from '../../types';
import { postsScreenStyles as styles } from './PostsScreen.style';

type PostsRouteProp = RouteProp<RootStackParamList, 'Posts'>;
type PostsNavigationProp = NativeStackNavigationProp<RootStackParamList>;

export const PostsScreen: React.FC = () => {
  const navigation = useNavigation<PostsNavigationProp>();
  const route = useRoute<PostsRouteProp>();
  const params = route.params;
  const cachedProfile = getCachedProfile();
  const [commentsPost, setCommentsPost] = useState<Post | null>(null);
  const [likesPost, setLikesPost] = useState<Post | null>(null);
  const [sharePost, setSharePost] = useState<Post | null>(null);
  const [menuPost, setMenuPost] = useState<Post | null>(null);
  const [confirmDeletePost, setConfirmDeletePost] = useState<Post | null>(null);
  const [deletingPostId, setDeletingPostId] = useState<string | null>(null);
  const [pendingFocusCommentId, setPendingFocusCommentId] = useState<
    string | null
  >(null);
  const routeProfileIdentifiers = useMemo(
    () =>
      [params?.userId, params?.firebaseUid]
        .map(value => value?.trim())
        .filter((value): value is string => Boolean(value)),
    [params?.firebaseUid, params?.userId],
  );
  const ownProfileIdentifiers = useMemo(
    () =>
      [cachedProfile?.id, cachedProfile?.firebaseUid]
        .map(value => value?.trim())
        .filter((value): value is string => Boolean(value)),
    [cachedProfile?.firebaseUid, cachedProfile?.id],
  );
  const scopedProfileIdentifiers = useMemo(
    () =>
      routeProfileIdentifiers.length > 0
        ? routeProfileIdentifiers
        : ownProfileIdentifiers,
    [ownProfileIdentifiers, routeProfileIdentifiers],
  );
  const profileOwnerId = scopedProfileIdentifiers[0];
  const profileIdentifiers = useMemo(() => {
    return new Set(scopedProfileIdentifiers);
  }, [scopedProfileIdentifiers]);

  const source = useMemo<PostFeedSourceConfig>(() => {
    if (params?.source === 'shared' && params.initialPostId) {
      return {
        type: 'shared',
        postId: params.initialPostId,
      };
    }

    if (params?.source === 'post' && params.initialPostId) {
      return {
        type: 'post',
        postId: params.initialPostId,
      };
    }

    return {
      type: 'profile',
      userId: params?.userId || params?.firebaseUid,
      postId: params?.initialPostId,
    };
  }, [params?.firebaseUid, params?.initialPostId, params?.source, params?.userId]);

  const {
    handleBookmark,
    handleLike,
    handleLoadMore,
    handleRefresh,
    loading,
    loadingMore,
    message,
    posts,
    refreshing,
    updatePostById,
  } = usePostResultsFeed(source);

  const ownProfileIdentifierSet = useMemo(
    () => new Set(ownProfileIdentifiers),
    [ownProfileIdentifiers],
  );
  const isOwnProfileFeed = useMemo(() => {
    if (source.type !== 'profile') {
      return false;
    }

    if (routeProfileIdentifiers.length === 0) {
      return true;
    }

    return routeProfileIdentifiers.some(identifier =>
      ownProfileIdentifierSet.has(identifier),
    );
  }, [ownProfileIdentifierSet, routeProfileIdentifiers, source.type]);

  const filteredPosts = useMemo(() => {
    const resolvePostType = (post: Post) =>
      post.postType ||
      (post.mediaType === 'video'
        ? 'video'
        : post.mediaType === 'image'
        ? 'image'
        : 'text');

    const profileScopedPosts =
      source.type === 'profile'
        ? profileIdentifiers.size === 0
          ? []
          : posts.filter(post => {
              const postIdentifiers = [post.user?.id]
                .map(value => value?.trim())
                .filter((value): value is string => Boolean(value));

              return postIdentifiers.some(identifier =>
                profileIdentifiers.has(identifier),
              );
            })
        : posts;

    const activePosts = profileScopedPosts.filter(
      post => post.isActive !== false,
    );

    if (params?.filter === 'images') {
      return activePosts.filter(post => resolvePostType(post) === 'image');
    }

    if (params?.filter === 'videos') {
      return activePosts.filter(post => resolvePostType(post) === 'video');
    }

    return activePosts;
  }, [params?.filter, posts, profileIdentifiers, source]);

  useEffect(() => {
    setPendingFocusCommentId(params?.initialCommentId || null);
  }, [params?.initialCommentId]);

  useEffect(() => {
    if (!params?.initialPostId || !pendingFocusCommentId || commentsPost) {
      return;
    }

    const targetPost = filteredPosts.find(
      post => post.id === params.initialPostId,
    );

    if (targetPost) {
      setCommentsPost(targetPost);
    }
  }, [
    commentsPost,
    filteredPosts,
    params?.initialPostId,
    pendingFocusCommentId,
  ]);

  const handleOpenProfileFromPost = useCallback(
    (post: Post) => {
      const targetFirebaseUid = post.user?.firebaseUid;
      const currentFirebaseUid = auth().currentUser?.uid;

      if (
        targetFirebaseUid &&
        currentFirebaseUid &&
        targetFirebaseUid === currentFirebaseUid
      ) {
        navigation.navigate('MainTabs', {screen: 'Profile'});
        return;
      }

      navigation.navigate('UserProfile', {
        userId: post.user?.id,
        firebaseUid: targetFirebaseUid,
        displayName: post.user?.displayName || post.user?.username,
        username: post.user?.username,
        source: 'search',
      });
    },
    [navigation],
  );

  const handleBackPress = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
      return;
    }

    if (params?.source === 'post' && params?.origin === 'search') {
      navigation.navigate('MainTabs', {
        screen: 'Search',
      });
      return;
    }

    navigation.navigate('MainTabs');
  }, [navigation, params?.origin, params?.source]);

  const emptyText = useMemo(
    () =>
      params?.source === 'shared'
        ? 'This shared post is unavailable or you no longer have access to it.'
        : params?.filter === 'videos'
        ? 'Video posts will appear here in the same feed layout.'
        : params?.filter === 'images'
        ? 'Image posts will appear here in the same feed layout.'
        : 'Posts will appear here when they are available.',
    [params?.filter, params?.source],
  );

  const emptyTitle = useMemo(
    () =>
      params?.source === 'shared'
        ? 'Shared post unavailable'
        : params?.filter === 'videos'
        ? 'No videos yet'
        : params?.filter === 'images'
        ? 'No images yet'
        : 'No posts yet',
    [params?.filter, params?.source],
  );

  const loadingText = useMemo(
    () =>
      params?.source === 'shared'
        ? 'Opening shared post'
        : params?.source === 'post'
        ? 'Loading post'
        : 'Loading posts',
    [params?.source],
  );

  const title = useMemo(() => params?.title || 'Posts', [params?.title]);
  const useAnimatedSearchResultHeader = useMemo(
    () => params?.source === 'post' && params?.origin === 'search',
    [params?.origin, params?.source],
  );

  const handleCommentPress = useCallback((post: Post) => {
    setCommentsPost(post);
  }, []);

  const handleLikesPress = useCallback((post: Post) => {
    setLikesPost(post);
  }, []);

  const handleCloseComments = useCallback(() => {
    setCommentsPost(null);
    setPendingFocusCommentId(null);
  }, []);

  const handleFocusHandled = useCallback(() => {
    setPendingFocusCommentId(null);
  }, []);

  const handleCommentsPostUpdate = useCallback(
    (postId: string, updater: (post: Post) => Post) => {
      updatePostById(postId, updater);
      setCommentsPost(current =>
        current?.id === postId ? updater(current) : current,
      );
      setLikesPost(current =>
        current?.id === postId ? updater(current) : current,
      );
    },
    [updatePostById],
  );

  const handleCloseLikes = useCallback(() => {
    setLikesPost(null);
  }, []);

  const handleOpenPostMenu = useCallback(
    (post: Post) => {
      if (!isOwnProfileFeed || deletingPostId) {
        return;
      }

      setMenuPost(post);
    },
    [deletingPostId, isOwnProfileFeed],
  );

  const handleDeletePost = useCallback(async () => {
    const activePost = confirmDeletePost;

    if (!activePost || deletingPostId) {
      return;
    }

    const user = auth().currentUser;
    if (!user) {
      showAlert('Unable to delete post', 'No authenticated user found.');
      return;
    }

    const activePostId = activePost.id;
    setDeletingPostId(activePostId);

    try {
      const token = await user.getIdToken();
      await postsApi.softDeletePost(token, activePostId);

      setConfirmDeletePost(null);
      updatePostById(activePostId, post => ({
        ...post,
        isActive: false,
      }));
      setCommentsPost(current =>
        current?.id === activePostId ? null : current,
      );
      setLikesPost(current => (current?.id === activePostId ? null : current));
      setPendingFocusCommentId(current =>
        commentsPost?.id === activePostId ? null : current,
      );

      const cachedProfile = getCachedProfile();
      if (cachedProfile) {
        const nextProfilePosts = (cachedProfile.profilePosts || []).filter(
          post => post.id !== activePostId,
        );
        setCachedProfile({
          ...cachedProfile,
          profilePosts: nextProfilePosts,
          profileStats: {
            posts: nextProfilePosts.length,
            friends: cachedProfile.profileStats?.friends || 0,
          },
        });
      }
    } catch (error) {
      showAlert(
        'Unable to delete post',
        error instanceof Error ? error.message : 'Please try again.',
      );
    } finally {
      setDeletingPostId(null);
    }
  }, [commentsPost?.id, confirmDeletePost, deletingPostId, updatePostById]);

  return (
    <>
      <PostFeedList
        emptyText={emptyText}
        emptyTitle={emptyTitle}
        loading={loading}
        loadingMore={loadingMore}
        loadingText={loadingText}
        message={message}
        onBackPress={
          useAnimatedSearchResultHeader ? handleBackPress : undefined
        }
        onBookmark={handleBookmark}
        onCommentPress={handleCommentPress}
        onLike={handleLike}
        onLikesPress={handleLikesPress}
        onLoadMore={handleLoadMore}
        onMenuPress={handleOpenPostMenu}
        onPressProfile={
          params?.source === 'shared' ||
          (params?.source === 'post' && params?.origin === 'search')
            ? handleOpenProfileFromPost
            : undefined
        }
        onRefresh={handleRefresh}
        onShare={setSharePost}
        showMenu={true}
        posts={filteredPosts}
        refreshing={refreshing}
        title={title}
        initialPostId={params?.initialPostId}
        useAnimatedSearchResultHeader={useAnimatedSearchResultHeader}
        useFeedSkeleton={true}
      />

      {/* Step 1: Action sheet — ask user what they want to do */}
      <Modal
        isVisible={Boolean(menuPost)}
        onBackdropPress={() => setMenuPost(null)}
        onBackButtonPress={() => setMenuPost(null)}
        style={styles.actionModal}
        animationIn="fadeIn"
        animationOut="fadeOut"
        backdropOpacity={0}
        useNativeDriver>
        <View style={styles.actionSheet}>
          <Text style={styles.actionTitle}>Post actions</Text>

          <Pressable
            disabled={!menuPost || Boolean(deletingPostId)}
            style={[styles.actionSheetButton, styles.actionSheetButtonDanger]}
            testID="post-action-delete"
            onPress={() => {
              setConfirmDeletePost(menuPost);
              setMenuPost(null);
            }}>
            <Text style={styles.actionSheetButtonDangerText}>Delete Post</Text>
          </Pressable>

          <Pressable
            style={styles.actionSheetCancel}
            testID="post-action-cancel"
            onPress={() => setMenuPost(null)}>
            <Text style={styles.actionSheetCancelText}>Cancel</Text>
          </Pressable>
        </View>
      </Modal>

      {/* Step 2: Confirmation modal — confirm before actually deleting */}
      <Modal
        isVisible={Boolean(confirmDeletePost)}
        onBackdropPress={() => (deletingPostId ? undefined : setConfirmDeletePost(null))}
        onBackButtonPress={() => (deletingPostId ? undefined : setConfirmDeletePost(null))}
        style={styles.actionModal}
        animationIn="fadeIn"
        animationOut="fadeOut"
        backdropOpacity={0.35}
        useNativeDriver>
        <View style={styles.actionSheet}>
          <Text style={styles.confirmTitle}>Delete this post?</Text>
          <Text style={styles.confirmText}>
            This will remove the post from your profile feed. You can&apos;t undo this action.
          </Text>

          <Pressable
            disabled={Boolean(deletingPostId)}
            style={[styles.actionSheetButton, styles.actionSheetButtonDanger]}
            testID="post-confirm-delete"
            onPress={() => {
              void handleDeletePost();
            }}>
            <Text style={styles.actionSheetButtonDangerText}>
              {deletingPostId ? 'Deleting...' : 'Yes, Delete'}
            </Text>
          </Pressable>

          <Pressable
            disabled={Boolean(deletingPostId)}
            style={styles.actionSheetCancel}
            testID="post-confirm-cancel"
            onPress={() => setConfirmDeletePost(null)}>
            <Text style={styles.actionSheetCancelText}>Cancel</Text>
          </Pressable>
        </View>
      </Modal>

      <PostCommentsModal
        visible={Boolean(commentsPost)}
        post={commentsPost}
        focusCommentId={pendingFocusCommentId}
        onClose={handleCloseComments}
        onFocusHandled={handleFocusHandled}
        onPostUpdate={handleCommentsPostUpdate}
      />

      <PostLikesModal
        visible={Boolean(likesPost)}
        post={likesPost}
        onClose={handleCloseLikes}
      />

      <ShareContentModal
        visible={Boolean(sharePost)}
        contentType="post"
        postId={sharePost?.id || ''}
        thumbnailUrl={
          sharePost?.media?.thumbnailUrl ||
          sharePost?.imageUrl ||
          sharePost?.mediaUrl ||
          ''
        }
        mediaUrl={sharePost?.media?.secureUrl || sharePost?.mediaUrl || ''}
        caption={sharePost?.caption || ''}
        authorName={sharePost?.user?.displayName || ''}
        authorAvatar={sharePost?.user?.avatarUrl || ''}
        authorId={sharePost?.user?.id || ''}
        onClose={() => setSharePost(null)}
        onShareComplete={newCount => {
          if (sharePost) {
            updatePostById(sharePost.id, post => ({
              ...post,
              sharesCount: newCount,
            }));
          }
        }}
      />
    </>
  );
};