import React from 'react';
import {ActivityIndicator, Image, Pressable, Text, View} from 'react-native';
import {Colors} from '../../theme';
import {type ProfileTabKey} from './ProfileTabs';
import {profilePostGridStyles as styles} from './ProfilePostGrid.style';

type ProfilePost = {
  id: string;
  image: string;
  mediaUrl?: string;
  mediaType?: 'image' | 'video';
  thumbnailUrl?: string;
};

type ProfilePostGridProps = {
  loading: boolean;
  activeTab: ProfileTabKey;
  posts: ProfilePost[];
  onPressPost: (postId: string, activeTab: ProfileTabKey) => void;
};

const TAB_TITLES: Record<Exclude<ProfileTabKey, 'grid'>, string> = {
  videos: 'Videos',
  tagged: 'Tagged',
};

export const ProfilePostGrid: React.FC<ProfilePostGridProps> = ({
  loading,
  activeTab,
  posts,
  onPressPost,
}) => {
  const filteredPosts =
    activeTab === 'videos'
      ? posts.filter(post => post.mediaType === 'video')
      : activeTab === 'grid'
        ? posts
        : [];

  if (loading && posts.length === 0) {
    return (
      <View style={styles.loadingWrap}>
        <ActivityIndicator size="large" color={Colors.accent.purple} />
        <Text style={styles.loadingText}>Loading your profile</Text>
      </View>
    );
  }

  if (activeTab === 'tagged') {
    return (
      <View style={styles.placeholderCard}>
        <Text style={styles.placeholderTitle}>{TAB_TITLES[activeTab]} tab</Text>
        <Text style={styles.placeholderText}>
          This section is ready for real social activity when you add it.
        </Text>
      </View>
    );
  }

  if (filteredPosts.length === 0) {
    return (
      <View style={styles.placeholderCard}>
        <Text style={styles.placeholderTitle}>
          {activeTab === 'videos' ? 'No videos yet' : 'No posts yet'}
        </Text>
        <Text style={styles.placeholderText}>
          {activeTab === 'videos'
            ? 'Video posts will appear here in the same grid layout.'
            : 'Posts will appear here as they are added to your profile.'}
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.grid}>
      {filteredPosts.map((post, index) => (
        <Pressable
          key={post.id}
          style={[styles.postTile, index % 3 === 1 ? styles.postTileRaised : null]}
          onPress={() => onPressPost(post.id, activeTab)}>
          <Image source={{uri: post.thumbnailUrl || post.image || post.mediaUrl}} style={styles.postImage} />
        </Pressable>
      ))}
    </View>
  );
};
