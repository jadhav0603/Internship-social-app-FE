import React, {useCallback, useMemo} from 'react';
import {FlatList, StatusBar, StyleSheet, Text, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {DynamicBackground} from '../../components/feed/DynamicBackground';
import {PostCard} from '../../components/feed/PostCard';
import {SettingsHeader} from '../../components/settings/SettingsHeader';
import {SettingsStackParamList} from '../../navigation/SettingsNavigator';
import {useFeedStore} from '../../store/feedStore';
import {settingsStyles} from '../../styles/settingsStyles';
import {Post} from '../../types';
import {Colors, Fonts} from '../../theme';

type Props = NativeStackScreenProps<SettingsStackParamList, 'SavedPosts'>;

export const SavedPostsScreen: React.FC<Props> = ({navigation}) => {
  const insets = useSafeAreaInsets();
  const posts = useFeedStore(state => state.posts);
  const toggleLike = useFeedStore(state => state.toggleLike);
  const toggleBookmark = useFeedStore(state => state.toggleBookmark);

  const savedPosts = useMemo(() => posts.filter(post => post.isBookmarked), [posts]);

  const handleLike = useCallback(
    (postId: string) => {
      toggleLike(postId);
    },
    [toggleLike],
  );

  const handleBookmark = useCallback(
    async (postId: string) => {
      const currentPost = posts.find(post => post.id === postId);
      if (!currentPost) return;

      toggleBookmark(postId);

      try {
        const result = await socialApi.toggleSavePost(postId);
        if (result.isBookmarked !== !currentPost.isBookmarked) {
          toggleBookmark(postId);
        }
      } catch {
        toggleBookmark(postId);
      }
    },
    [posts, toggleBookmark],
  );

  const renderItem = useCallback(
    ({item, index}: {item: Post; index: number}) => (
      <PostCard
        post={item}
        index={index}
        onLike={handleLike}
        onBookmark={handleBookmark}
      />
    ),
    [handleBookmark, handleLike],
  );

  const keyExtractor = useCallback((item: Post) => item.id, []);

  return (
    <View style={settingsStyles.root}>
      <DynamicBackground />
      <StatusBar translucent barStyle="light-content" backgroundColor="transparent" />
      <View style={{paddingTop: insets.top}}>
        <SettingsHeader
          title="Saved"
          subtitle="Posts you bookmarked"
          showBackButton
          onBackPress={navigation.goBack}
        />
      </View>

      {savedPosts.length === 0 ? (
        <View style={styles.emptyWrap}>
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No saved posts yet</Text>
            <Text style={styles.emptyText}>
              Bookmark posts from the feed and they will appear here.
            </Text>
          </View>
        </View>
      ) : (
        <FlatList
          data={savedPosts}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  listContent: {
    paddingTop: 10,
    paddingBottom: 28,
  },
  emptyWrap: {
    flex: 1,
    paddingHorizontal: 18,
    paddingTop: 20,
    justifyContent: 'center',
  },
  emptyCard: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    backgroundColor: 'rgba(255,255,255,0.06)',
    paddingHorizontal: 18,
    paddingVertical: 20,
    alignItems: 'center',
  },
  emptyTitle: {
    color: Colors.text.primary,
    fontSize: Fonts.size.lg,
    fontWeight: Fonts.weight.bold,
  },
  emptyText: {
    marginTop: 8,
    textAlign: 'center',
    color: Colors.text.secondary,
    fontSize: Fonts.size.base,
    lineHeight: 22,
  },
});
