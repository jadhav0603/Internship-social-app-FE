import auth from '@react-native-firebase/auth';
import {useNavigation, useRoute} from '@react-navigation/native';
import {type NativeStackNavigationProp} from '@react-navigation/native-stack';
import {type RouteProp} from '@react-navigation/native';
import React, {useCallback, useMemo, useState} from 'react';
import {ShareContentModal} from '../../components/common/ShareContentModal';
import {PostCommentsModal} from '../../components/feed/PostCommentsModal';
import {PostFeedList} from '../../components/feed/PostFeedList';
import {PostLikesModal} from '../../components/feed/PostLikesModal';
import {usePostResultsFeed} from '../../hooks/usePostResultsFeed';
import {type RootStackParamList} from '../../navigation/RootNavigator';
import {type PostFeedSourceConfig} from '../../navigation/routeParams';
import {type Post} from '../../types';

type SearchResultsRouteProp = RouteProp<RootStackParamList, 'SearchResults'>;
type SearchResultsNavigationProp = NativeStackNavigationProp<RootStackParamList>;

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
  const navigation = useNavigation<SearchResultsNavigationProp>();
  const route = useRoute<SearchResultsRouteProp>();
  const params = route.params;
  const [commentsPost, setCommentsPost] = useState<Post | null>(null);
  const [likesPost, setLikesPost] = useState<Post | null>(null);
  const [sharePost, setSharePost] = useState<Post | null>(null);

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
    updatePostById,
  } = usePostResultsFeed(source);
  const copy = getScreenCopy(params.source);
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

    navigation.navigate('MainTabs', {
      screen: 'Search',
    });
  }, [navigation]);

  const handleCommentPress = useCallback((post: Post) => {
    setCommentsPost(post);
  }, []);

  const handleLikesPress = useCallback((post: Post) => {
    setLikesPost(post);
  }, []);

  const handleCommentsPostUpdate = useCallback(
    (postId: string, updater: (post: Post) => Post) => {
      updatePostById(postId, updater);
      setCommentsPost(current => (current?.id === postId ? updater(current) : current));
      setLikesPost(current => (current?.id === postId ? updater(current) : current));
    },
    [updatePostById],
  );

  return (
    <>
      <PostFeedList
        emptyText={copy.emptyText}
        emptyTitle={copy.emptyTitle}
        loading={loading}
        loadingMore={loadingMore}
        loadingText={copy.loadingText}
        message={message}
        onBackPress={handleBackPress}
        onBookmark={handleBookmark}
        onCommentPress={handleCommentPress}
        onLike={handleLike}
        onLikesPress={handleLikesPress}
        onLoadMore={handleLoadMore}
        onPressProfile={handleOpenProfileFromPost}
        onRefresh={handleRefresh}
        onShare={setSharePost}
        posts={posts}
        refreshing={refreshing}
        title={params.title || params.value}
        useAnimatedSearchResultHeader
      />

      <PostCommentsModal
        visible={Boolean(commentsPost)}
        post={commentsPost}
        onClose={() => setCommentsPost(null)}
        onPostUpdate={handleCommentsPostUpdate}
      />

      <PostLikesModal
        visible={Boolean(likesPost)}
        post={likesPost}
        onClose={() => setLikesPost(null)}
      />

      <ShareContentModal
        visible={Boolean(sharePost)}
        contentType="post"
        postId={sharePost?.id || ''}
        thumbnailUrl={sharePost?.media?.thumbnailUrl || sharePost?.imageUrl || sharePost?.mediaUrl || ''}
        mediaUrl={sharePost?.media?.secureUrl || sharePost?.mediaUrl || ''}
        caption={sharePost?.caption || ''}
        authorName={sharePost?.user?.displayName || ''}
        authorAvatar={sharePost?.user?.avatarUrl || ''}
        authorId={sharePost?.user?.id || ''}
        onClose={() => setSharePost(null)}
        onShareComplete={(newCount) => {
          if (sharePost) {
            updatePostById(sharePost.id, post => ({...post, sharesCount: newCount}));
          }
        }}
      />
    </>
  );
};
