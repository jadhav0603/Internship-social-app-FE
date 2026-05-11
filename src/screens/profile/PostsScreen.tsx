import {useRoute} from '@react-navigation/native';
import {type RouteProp} from '@react-navigation/native';
import React, {useEffect, useMemo, useState} from 'react';
import {PostFeedList} from '../../components/feed/PostFeedList';
import {PostCommentsModal} from '../../components/feed/PostCommentsModal';
import {PostLikesModal} from '../../components/feed/PostLikesModal';
import {usePostResultsFeed} from '../../hooks/usePostResultsFeed';
import {type RootStackParamList} from '../../navigation/RootNavigator';
import {type PostFeedSourceConfig} from '../../navigation/routeParams';
import {Post} from '../../types';

type PostsRouteProp = RouteProp<RootStackParamList, 'Posts'>;

export const PostsScreen: React.FC = () => {
  const route = useRoute<PostsRouteProp>();
  const params = route.params;
  const [commentsPost, setCommentsPost] = useState<Post | null>(null);
  const [likesPost, setLikesPost] = useState<Post | null>(null);
  const [pendingFocusCommentId, setPendingFocusCommentId] = useState<string | null>(
    params?.initialCommentId || null,
  );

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

    const targetPost = posts.find(post => post.id === params.initialPostId);

    if (targetPost) {
      setCommentsPost(targetPost);
    }
  }, [commentsPost, params?.initialPostId, pendingFocusCommentId, posts]);

  return (
    <>
      <PostFeedList
        emptyText={
          params?.filter === 'videos'
            ? 'Video posts will appear here in the same feed layout.'
            : 'Posts will appear here when they are available.'
        }
        emptyTitle={params?.filter === 'videos' ? 'No videos yet' : 'No posts yet'}
        loading={loading}
        loadingMore={loadingMore}
        loadingText={
          params?.source === 'post' ? 'Loading post' : 'Loading posts'
        }
        message={message}
        onBookmark={handleBookmark}
        onCommentPress={setCommentsPost}
        onLike={handleLike}
        onLikesPress={setLikesPost}
        onLoadMore={handleLoadMore}
        onRefresh={handleRefresh}
        posts={filteredPosts}
        refreshing={refreshing}
        title={params?.title || 'Posts'}
      />

      <PostCommentsModal
        visible={Boolean(commentsPost)}
        post={commentsPost}
        focusCommentId={commentsPost ? pendingFocusCommentId : null}
        onFocusHandled={() => setPendingFocusCommentId(null)}
        onClose={() => setCommentsPost(null)}
        onPostUpdate={(postId, updater) => {
          updatePostById(postId, updater);
          setCommentsPost(current =>
            current?.id === postId ? updater(current) : current,
          );
          setLikesPost(current =>
            current?.id === postId ? updater(current) : current,
          );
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
