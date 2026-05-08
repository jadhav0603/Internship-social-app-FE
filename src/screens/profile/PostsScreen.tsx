import auth from '@react-native-firebase/auth';
import {useFocusEffect, useNavigation, useRoute} from '@react-navigation/native';
import {type NativeStackNavigationProp} from '@react-navigation/native-stack';
import React, {useCallback, useMemo, useState} from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, {useAnimatedScrollHandler, useSharedValue} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Svg, {Path} from 'react-native-svg';
import {postsApi} from '../../api/postsApi';
import {PostCard} from '../../components/feed/PostCard';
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
        const data = await postsApi.getMyPosts(token);
        setPosts(data);
        setMessage(null);
      } catch (error) {
        setMessage(error instanceof Error ? error.message : 'Unable to load your posts.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [user],
  );

  useFocusEffect(
    useCallback(() => {
      loadPosts();
    }, [loadPosts]),
  );

  const filteredPosts = useMemo(() => {
    if (params?.filter === 'videos') {
      return posts.filter(post => post.mediaType === 'video');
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

  const handleLike = useCallback((id: string) => {
    setPosts(currentPosts =>
      currentPosts.map(post =>
        post.id === id
          ? {
              ...post,
              isLiked: !post.isLiked,
              likesCount: post.likesCount + (post.isLiked ? -1 : 1),
            }
          : post,
      ),
    );
  }, []);

  const handleBookmark = useCallback((id: string) => {
    setPosts(currentPosts =>
      currentPosts.map(post =>
        post.id === id ? {...post, isBookmarked: !post.isBookmarked} : post,
      ),
    );
  }, []);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: event => {
      scrollY.value = event.contentOffset.y;
    },
  });

  const onViewableItemsChanged = useCallback(
    ({viewableItems}: any) => {
      if (viewableItems.length > 0) {
        const activeItem = viewableItems.find((v: any) => v.isViewable)?.item || viewableItems[0].item;
        setActivePostUrl(activeItem?.imageUrl || null);
      }
    },
    [setActivePostUrl],
  );

  const viewabilityConfig = {
    itemVisiblePercentThreshold: 50,
  };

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
          renderItem={({item, index}) => (
            <PostCard
              post={item}
              index={index}
              scrollY={scrollY}
              onLike={handleLike}
              onBookmark={handleBookmark}
            />
          )}
          onScroll={scrollHandler}
          scrollEventThrottle={16}
          onViewableItemsChanged={onViewableItemsChanged}
          viewabilityConfig={viewabilityConfig}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadPosts(true)}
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
                {params?.filter === 'videos' ? 'No videos yet' : 'No posts yet'}
              </Text>
              <Text style={styles.emptyText}>
                {params?.filter === 'videos'
                  ? 'Your video posts will appear here.'
                  : 'Your posts will appear here after you create them.'}
              </Text>
            </View>
          }
          showsVerticalScrollIndicator={false}
        />
      )}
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
