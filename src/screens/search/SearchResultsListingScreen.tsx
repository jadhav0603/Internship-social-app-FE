import {useRoute} from '@react-navigation/native';
import {type RouteProp} from '@react-navigation/native';
import React, {useMemo} from 'react';
import {PostFeedList} from '../../components/feed/PostFeedList';
import {usePostResultsFeed} from '../../hooks/usePostResultsFeed';
import {type RootStackParamList} from '../../navigation/RootNavigator';
import {type PostFeedSourceConfig} from '../../navigation/routeParams';

type SearchResultsRouteProp = RouteProp<RootStackParamList, 'SearchResults'>;

const getScreenCopy = (source: 'tag' | 'location') => {
  if (source === 'tag') {
    return {
      emptyText: 'Posts using this tag will appear here.',
      emptyTitle: 'No tagged posts yet',
      loadingText: 'Loading tagged posts',
    };
  }

  return {
    emptyText: 'Posts from this location will appear here.',
    emptyTitle: 'No location posts yet',
    loadingText: 'Loading location posts',
  };
};

export const SearchResultsListingScreen: React.FC = () => {
  const route = useRoute<SearchResultsRouteProp>();
  const params = route.params;

  const source = useMemo<PostFeedSourceConfig>(() => {
    if (params.source === 'tag') {
      return {
        type: 'tag',
        value: params.value,
        postId: params.initialPostId,
      };
    }

    return {
      type: 'location',
      value: params.value,
      postId: params.initialPostId,
    };
  }, [params.initialPostId, params.source, params.value]);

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
  const copy = getScreenCopy(params.source);

  return (
    <PostFeedList
      emptyText={copy.emptyText}
      emptyTitle={copy.emptyTitle}
      loading={loading}
      loadingMore={loadingMore}
      loadingText={copy.loadingText}
      message={message}
      onBookmark={handleBookmark}
      onLike={handleLike}
      onLoadMore={handleLoadMore}
      onRefresh={handleRefresh}
      posts={posts}
      refreshing={refreshing}
      title={params.title || params.value}
    />
  );
};
