import auth from '@react-native-firebase/auth';
import {useFocusEffect, useNavigation, useRoute} from '@react-navigation/native';
import {type NativeStackNavigationProp} from '@react-navigation/native-stack';
import React, {useCallback, useMemo, useRef, useState} from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  RefreshControl,
  StatusBar,
  StyleSheet,
  Text,
  View,
  type ViewToken,
} from 'react-native';
import Animated, {
  useAnimatedScrollHandler,
  useSharedValue,
} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Svg, {Path} from 'react-native-svg';
import {postsApi} from '../../api/postsApi';
import {socialApi} from '../../api/socialApi';
import {PostCommentsModal} from '../../components/feed/PostCommentsModal';
import {PostCard} from '../../components/feed/PostCard';
import {PostLikesModal} from '../../components/feed/PostLikesModal';
import {type RootStackParamList} from '../../navigation/RootNavigator';
import {useFeedStore} from '../../store/feedStore';
import {Colors, Fonts, spacing} from '../../theme';
import {type Post} from '../../types';

type PostsScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Posts'>;

const BackIcon = () => (
  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
    <Path
      d="M15 18l-6-6 6-6"
      stroke={Colors.text.primary}
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const PostsScreen: React.FC = () => {
  const navigation = useNavigation<PostsScreenNavigationProp>();
  const route = useRoute();
  const insets = useSafeAreaInsets();
  const user = auth().currentUser;
  const params = route.params as RootStackParamList['Posts'];
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [commentsPost, setCommentsPost] = useState<Post | null>(null);
  const [likesPost, setLikesPost] = useState<Post | null>(null);
  const scrollY = useSharedValue(0);
  const {setActivePostUrl} = useFeedStore();

  const loadPosts = useCallback(
    async (isRefresh: boolean = false) => {
      if (!user) {
        setMessage('No authenticated user found.');
        setLoading(false);
        setRefreshing(false);
        return;
      }

      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const token = await user.getIdToken();
        const identifier = params?.firebaseUid || params?.userId;
        const data = identifier
          ? await postsApi.getUserPosts(token, identifier)
          : await postsApi.getMyPosts(token);
        setPosts(data);
        setMessage(null);
      } catch (error) {
        setMessage(error instanceof Error ? error.message : 'Unable to load your posts.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [params?.firebaseUid, params?.userId, user],
  );

  useFocusEffect(
    useCallback(() => {
      void loadPosts();
    }, [loadPosts]),
  );

  const filteredPosts = useMemo(() => {
    if (params?.filter === 'images') {
      return posts.filter(post => post.postType === 'image' || post.mediaType === 'image');
    }

    if (params?.filter === 'videos') {
      return posts.filter(post => post.postType === 'video' || post.mediaType === 'video');
    }

    return posts;
  }, [params?.filter, posts]);

  const selectedIndex = useMemo(() => {
    if (!params?.initialPostId) {
      return 0;
    }

    const index = filteredPosts.findIndex(post => post.id === params.initialPostId);
    return index >= 0 ? index : 0;
  }, [filteredPosts, params?.initialPostId]);

  const orderedPosts = useMemo(() => {
    if (filteredPosts.length === 0 || selectedIndex === 0) {
      return filteredPosts;
    }

    return [...filteredPosts.slice(selectedIndex), ...filteredPosts.slice(0, selectedIndex)];
  }, [filteredPosts, selectedIndex]);

  const updateLocalPost = useCallback((postId: string, updater: (post: Post) => Post) => {
    setPosts(currentPosts =>
      currentPosts.map(post => (post.id === postId ? updater(post) : post)),
    );
  }, []);

  const handleLike = useCallback(async (id: string) => {
    const currentPost = posts.find(post => post.id === id);

    if (!currentPost) {
      return;
    }

    const optimisticLiked = !currentPost.isLiked;
    const optimisticCount = Math.max(0, currentPost.likesCount + (currentPost.isLiked ? -1 : 1));

    updateLocalPost(id, post => ({
      ...post,
      isLiked: optimisticLiked,
      likesCount: optimisticCount,
    }));

    try {
      const response = await socialApi.togglePostLike(id);
      updateLocalPost(id, post => ({
        ...post,
        isLiked: response.action === 'liked',
        likesCount: optimisticCount,
      }));
    } catch {
      updateLocalPost(id, () => currentPost);
    }
  }, [posts, updateLocalPost]);

  const handleBookmark = useCallback(async (id: string) => {
    const currentPost = posts.find(post => post.id === id);
    if (!currentPost) return;

    setPosts(currentPosts =>
      currentPosts.map(post =>
        post.id === id ? {...post, isBookmarked: !post.isBookmarked} : post,
      ),
    );

    try {
      const result = await socialApi.toggleSavePost(id);
      if (result.isBookmarked !== !currentPost.isBookmarked) {
        setPosts(currentPosts =>
          currentPosts.map(post =>
            post.id === id ? {...post, isBookmarked: result.isBookmarked} : post,
          ),
        );
      }
    } catch {
      setPosts(currentPosts =>
        currentPosts.map(post =>
          post.id === id ? {...post, isBookmarked: currentPost.isBookmarked} : post,
        ),
      );
    }
  }, [posts]);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: event => {
      scrollY.value = event.contentOffset.y;
    },
  });

  const onViewableItemsChanged = useRef(
    ({viewableItems}: {viewableItems: ViewToken[]}) => {
      if (!viewableItems.length) {
        return;
      }

      const activeItem =
        (viewableItems.find(item => item.isViewable)?.item as Post | undefined) ??
        (viewableItems[0]?.item as Post | undefined);

      setActivePostUrl(activeItem?.imageUrl || null);
    },
  ).current;

  const viewabilityConfig = useRef({
    itemVisiblePercentThreshold: 50,
    minimumViewTime: 120,
  }).current;

  const handleOpenProfile = useCallback(
    (post: Post) => {
      const targetFirebaseUid = post.user.firebaseUid;
      const currentFirebaseUid = auth().currentUser?.uid;

      if (targetFirebaseUid && currentFirebaseUid && targetFirebaseUid === currentFirebaseUid) {
        navigation.navigate('Profile');
        return;
      }

      navigation.navigate('UserProfile', {
        userId: post.user.id,
        firebaseUid: targetFirebaseUid,
        displayName: post.user.displayName || post.user.username,
      });
    },
    [navigation],
  );

  if (loading && orderedPosts.length === 0) {
    return (
      <View style={styles.root}>
        <StatusBar translucent backgroundColor="transparent" barStyle="light-content" />
        <View style={[styles.header, {paddingTop: insets.top}]}>
          <Pressable style={styles.backButton} onPress={() => navigation.goBack()}>
            <BackIcon />
          </Pressable>
          <Text style={styles.title}>Posts</Text>
          <View style={styles.headerSpacer} />
        </View>
        <View style={styles.loadingWrap}>
          <ActivityIndicator color={Colors.accent.purple} size="large" />
          <Text style={styles.loadingText}>Loading your posts</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <StatusBar translucent backgroundColor="transparent" barStyle="light-content" />

      <View style={[styles.header, {paddingTop: insets.top}]}>
        <Pressable style={styles.backButton} onPress={() => navigation.goBack()}>
          <BackIcon />
        </Pressable>
        <Text style={styles.title}>Posts</Text>
        <View style={styles.headerSpacer} />
      </View>

      {message && orderedPosts.length === 0 ? (
        <View style={styles.emptyWrap}>
          <Text style={styles.emptyTitle}>No posts yet</Text>
          <Text style={styles.emptyText}>{message}</Text>
        </View>
      ) : (
        <Animated.FlatList
          data={orderedPosts}
          keyExtractor={item => item.id}
          renderItem={({item}) => (
            <PostCard
              post={item}
              scrollY={scrollY}
              onLike={handleLike}
              onBookmark={handleBookmark}
              onCommentPress={post => setCommentsPost(post)}
              onLikesPress={post => setLikesPost(post)}
              onPressProfile={handleOpenProfile}
            />
          )}
          onScroll={scrollHandler}
          scrollEventThrottle={16}
          onViewableItemsChanged={onViewableItemsChanged}
          viewabilityConfig={viewabilityConfig}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void loadPosts(true)}
              tintColor={Colors.accent.purple}
              colors={[Colors.accent.purple, Colors.accent.pink]}
              progressBackgroundColor="rgba(18,18,26,0.95)"
            />
          }
          contentContainerStyle={{
            paddingTop: insets.top + 76,
            paddingBottom: insets.bottom + spacing.xl,
          }}
          ListEmptyComponent={
            <View style={styles.emptyWrap}>
              <Text style={styles.emptyTitle}>
                {params?.filter === 'videos'
                  ? 'No videos yet'
                  : params?.filter === 'images'
                    ? 'No images yet'
                    : 'No posts yet'}
              </Text>
              <Text style={styles.emptyText}>
                {params?.filter === 'videos'
                  ? 'Your video posts will appear here.'
                  : params?.filter === 'images'
                    ? 'Your image posts will appear here.'
                    : 'Your posts will appear here after you create them.'}
              </Text>
            </View>
          }
          showsVerticalScrollIndicator={false}
          removeClippedSubviews={Platform.OS === 'android'}
          initialNumToRender={4}
          maxToRenderPerBatch={4}
          windowSize={7}
          updateCellsBatchingPeriod={16}
        />
      )}

      <PostCommentsModal
        visible={Boolean(commentsPost)}
        post={commentsPost}
        onClose={() => setCommentsPost(null)}
        onPostUpdate={(postId, updater) => {
          updateLocalPost(postId, updater);
          setCommentsPost(current => (current?.id === postId ? updater(current) : current));
          setLikesPost(current => (current?.id === postId ? updater(current) : current));
        }}
      />

      <PostLikesModal
        visible={Boolean(likesPost)}
        post={likesPost}
        onClose={() => setLikesPost(null)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.bg.primary,
  },
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    height: 76,
    paddingHorizontal: spacing.base,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    color: Colors.text.primary,
    fontSize: Fonts.size.xxl,
    fontWeight: Fonts.weight.bold,
  },
  headerSpacer: {
    width: 44,
    height: 44,
  },
  loadingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  loadingText: {
    color: Colors.text.secondary,
    fontSize: Fonts.size.base,
  },
  emptyWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  emptyTitle: {
    color: Colors.text.primary,
    fontSize: Fonts.size.xxl,
    fontWeight: Fonts.weight.bold,
    marginBottom: spacing.sm,
  },
  emptyText: {
    color: Colors.text.secondary,
    fontSize: Fonts.size.base,
    textAlign: 'center',
    lineHeight: 22,
  },
});
