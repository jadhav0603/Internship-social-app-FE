import {useRoute, type RouteProp} from '@react-navigation/native';
import React, {useEffect, useMemo, useState} from 'react';
import {PostCommentsModal} from '../../components/feed/PostCommentsModal';
import {PostFeedList} from '../../components/feed/PostFeedList';
import {PostLikesModal} from '../../components/feed/PostLikesModal';
import {usePostResultsFeed} from '../../hooks/usePostResultsFeed';
import {type RootStackParamList} from '../../navigation/RootNavigator';
import {type PostFeedSourceConfig} from '../../navigation/routeParams';
import {getCachedProfile} from '../../services/profile';
import {type Post} from '../../types';

type PostsRouteProp = RouteProp<RootStackParamList, 'Posts'>;

export const PostsScreen: React.FC = () => {
  const route = useRoute<PostsRouteProp>();
  const params = route.params;
  const cachedProfile = getCachedProfile();
  const [commentsPost, setCommentsPost] = useState<Post | null>(null);
  const [likesPost, setLikesPost] = useState<Post | null>(null);
  const [pendingFocusCommentId, setPendingFocusCommentId] = useState<string | null>(null);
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
    () => (routeProfileIdentifiers.length > 0 ? routeProfileIdentifiers : ownProfileIdentifiers),
    [ownProfileIdentifiers, routeProfileIdentifiers],
  );
  const profileOwnerId = scopedProfileIdentifiers[0];
  const profileIdentifiers = useMemo(() => {
    return new Set(scopedProfileIdentifiers);
  }, [scopedProfileIdentifiers]);

  const source = useMemo<PostFeedSourceConfig>(() => {
    if (params?.source === 'post' && params.initialPostId) {
      return {
        type: 'post',
        postId: params.initialPostId,
      };
    }

    return {
      type: 'profile',
      userId: profileOwnerId,
      postId: params?.initialPostId,
    };
  }, [params?.initialPostId, params?.source, profileOwnerId]);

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

  const filteredPosts = useMemo(() => {
    const resolvePostType = (post: Post) =>
      post.postType || (post.mediaType === 'video' ? 'video' : post.mediaType === 'image' ? 'image' : 'text');

    const profileScopedPosts =
      source.type === 'profile'
        ? profileIdentifiers.size === 0
          ? []
          : posts.filter(post => {
              const postIdentifiers = [post.user?.id]
                .map(value => value?.trim())
                .filter((value): value is string => Boolean(value));

              return postIdentifiers.some(identifier => profileIdentifiers.has(identifier));
            })
        : posts;

    if (params?.filter === 'images') {
      return profileScopedPosts.filter(post => resolvePostType(post) === 'image');
    }

    if (params?.filter === 'videos') {
      return profileScopedPosts.filter(post => resolvePostType(post) === 'video');
    }

    return profileScopedPosts;
  }, [params?.filter, posts, profileIdentifiers, source]);

  useEffect(() => {
    setPendingFocusCommentId(params?.initialCommentId || null);
  }, [params?.initialCommentId]);

  useEffect(() => {
    if (!params?.initialPostId || !pendingFocusCommentId || commentsPost) {
      return;
    }

    const targetPost = filteredPosts.find(post => post.id === params.initialPostId);

    if (targetPost) {
      setCommentsPost(targetPost);
    }
  }, [commentsPost, filteredPosts, params?.initialPostId, pendingFocusCommentId]);

  return (
    <>
      <PostFeedList
        emptyText={
          params?.filter === 'videos'
            ? 'Video posts will appear here in the same feed layout.'
            : params?.filter === 'images'
              ? 'Image posts will appear here in the same feed layout.'
            : 'Posts will appear here when they are available.'
        }
        emptyTitle={
          params?.filter === 'videos'
            ? 'No videos yet'
            : params?.filter === 'images'
              ? 'No images yet'
              : 'No posts yet'
        }
        loading={loading}
        loadingMore={loadingMore}
        loadingText={params?.source === 'post' ? 'Loading post' : 'Loading posts'}
        message={message}
        onBookmark={handleBookmark}
        onCommentPress={post => setCommentsPost(post)}
        onLike={handleLike}
        onLikesPress={post => setLikesPost(post)}
        onLoadMore={handleLoadMore}
        onRefresh={handleRefresh}
        posts={filteredPosts}
        refreshing={refreshing}
        title={params?.title || 'Posts'}
      />

      <PostCommentsModal
        visible={Boolean(commentsPost)}
        post={commentsPost}
        focusCommentId={pendingFocusCommentId}
        onClose={() => {
          setCommentsPost(null);
          setPendingFocusCommentId(null);
        }}
        onFocusHandled={() => setPendingFocusCommentId(null)}
        onPostUpdate={(postId, updater) => {
          updatePostById(postId, updater);
          setCommentsPost(current => (current?.id === postId ? updater(current) : current));
          setLikesPost(current => (current?.id === postId ? updater(current) : current));
        }}
      />

      <PostLikesModal
        visible={Boolean(likesPost)}
        post={likesPost}
        onClose={() => setLikesPost(null)}
      />
    </>
  );
};
