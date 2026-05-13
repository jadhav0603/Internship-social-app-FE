import auth from '@react-native-firebase/auth';
import {
  useNavigation,
  useRoute,
  type RouteProp,
} from '@react-navigation/native';
import {type NativeStackNavigationProp} from '@react-navigation/native-stack';
import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {PostCommentsModal} from '../../components/feed/PostCommentsModal';
import {PostFeedList} from '../../components/feed/PostFeedList';
import {PostLikesModal} from '../../components/feed/PostLikesModal';
import {usePostResultsFeed} from '../../hooks/usePostResultsFeed';
import {type RootStackParamList} from '../../navigation/RootNavigator';
import {type PostFeedSourceConfig} from '../../navigation/routeParams';
import {type Post} from '../../types';

type PostsRouteProp = RouteProp<RootStackParamList, 'Posts'>;
type PostsNavigationProp = NativeStackNavigationProp<RootStackParamList>;

export const PostsScreen: React.FC = () => {
  const navigation = useNavigation<PostsNavigationProp>();
  const route = useRoute<PostsRouteProp>();
  const params = route.params;
  const [commentsPost, setCommentsPost] = useState<Post | null>(null);
  const [likesPost, setLikesPost] = useState<Post | null>(null);
  const [pendingFocusCommentId, setPendingFocusCommentId] = useState<string | null>(null);

  const source = useMemo<PostFeedSourceConfig>(() => {
    if (params?.source === 'post' && params.initialPostId) {
      return {
        type: 'post',
        postId: params.initialPostId,
      };
    }

    return {
      type: 'profile',
      userId: params?.userId,
      postId: params?.initialPostId,
    };
  }, [params?.initialPostId, params?.source, params?.userId]);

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
    if (params?.filter === 'images') {
      return posts.filter(post => post.postType === 'image' || post.mediaType === 'image');
    }

    if (params?.filter === 'videos') {
      return posts.filter(post => post.mediaType === 'video');
    }

    return posts;
  }, [params?.filter, posts]);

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

  const handleOpenProfileFromPost = useCallback(
    (post: Post) => {
      const targetFirebaseUid = post.user?.firebaseUid;
      const currentFirebaseUid = auth().currentUser?.uid;

      if (
        targetFirebaseUid &&
        currentFirebaseUid &&
        targetFirebaseUid === currentFirebaseUid
      ) {
        navigation.navigate('Profile');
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
        onPressProfile={
          params?.source === 'post' && params?.origin === 'search'
            ? handleOpenProfileFromPost
            : undefined
        }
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
