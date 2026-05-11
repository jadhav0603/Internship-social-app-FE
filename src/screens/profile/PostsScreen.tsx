import {useRoute} from '@react-navigation/native';
import {type RouteProp} from '@react-navigation/native';
import React, {useMemo} from 'react';
import {PostFeedList} from '../../components/feed/PostFeedList';
import {usePostResultsFeed} from '../../hooks/usePostResultsFeed';
import {type RootStackParamList} from '../../navigation/RootNavigator';
import {type PostFeedSourceConfig} from '../../navigation/routeParams';

type PostsRouteProp = RouteProp<RootStackParamList, 'Posts'>;

export const PostsScreen: React.FC = () => {
  const route = useRoute<PostsRouteProp>();
  const params = route.params;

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
  } = usePostResultsFeed(source);

  const filteredPosts = useMemo(() => {
    if (params?.filter === 'videos') {
      return posts.filter(post => post.mediaType === 'video');
    }

    return posts;
  }, [params?.filter, posts]);

  return (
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
      onLike={handleLike}
      onLoadMore={handleLoadMore}
      onRefresh={handleRefresh}
      posts={filteredPosts}
      refreshing={refreshing}
      title={params?.title || 'Posts'}
    />
  );
};
