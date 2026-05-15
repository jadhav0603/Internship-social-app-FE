import React, {memo, useMemo} from 'react';
import {Image, Pressable, Text, View} from 'react-native';
import {type ProfileTabKey} from './ProfileTabs';
import {profilePostGridStyles as styles} from './ProfilePostGrid.style';

type ProfilePost = {
  id: string;
  image: string;
  caption?: string;
  mediaUrl?: string;
  postType?: 'text' | 'image' | 'video';
  mediaType?: 'image' | 'video';
  thumbnailUrl?: string;
  isActive?: boolean;
  textStyle?: {
    backgroundColor?: string;
    textColor?: string;
  };
};

type ProfilePostGridProps = {
  loading: boolean;
  activeTab: ProfileTabKey;
  posts: ProfilePost[];
  onPressPost: (postId: string, activeTab: ProfileTabKey) => void;
};

export const ProfilePostGrid: React.FC<ProfilePostGridProps> = memo(({
  loading,
  activeTab,
  posts,
  onPressPost,
}) => {
  const visiblePosts = useMemo(
    () => posts.filter(post => post.isActive !== false),
    [posts],
  );

  const filteredPosts = useMemo(
    () =>
      activeTab === 'images'
        ? visiblePosts.filter(post => post.postType === 'image' || post.mediaType === 'image')
        : activeTab === 'videos'
          ? visiblePosts.filter(post => post.postType === 'video' || post.mediaType === 'video')
          : visiblePosts,
    [activeTab, posts],
  );

  if (loading && visiblePosts.length === 0) {
    return (
      <View style={styles.grid}>
        {Array.from({length: 6}).map((_, index) => (
          <View key={index} style={styles.postTile}>
            <View style={[styles.postTileCard, styles.skeletonTile]} />
          </View>
        ))}
      </View>
    );
  }

  if (filteredPosts.length === 0) {
    return (
      <View style={styles.placeholderCard}>
        <Text style={styles.placeholderTitle}>
          {activeTab === 'videos'
            ? 'No videos yet'
            : activeTab === 'images'
              ? 'No images yet'
              : 'No posts yet'}
        </Text>
        <Text style={styles.placeholderText}>
          {activeTab === 'videos'
            ? 'Video posts will appear here in the same grid layout.'
            : activeTab === 'images'
              ? 'Image posts will appear here in the same grid layout.'
              : 'Posts will appear here as they are added to your profile.'}
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.grid}>
      {filteredPosts.map(post => (
        <Pressable
          key={post.id}
          style={styles.postTile}
          onPress={() => onPressPost(post.id, activeTab)}>
          <View
            style={[
              styles.postTileCard,
              post.postType === 'text'
                ? {backgroundColor: post.textStyle?.backgroundColor || '#1A2033'}
                : null,
            ]}>
            {post.postType === 'text' ? (
              <View style={styles.textPostTile}>
                <Text
                  style={[
                    styles.textPostCaption,
                    {color: post.textStyle?.textColor || Colors.text.primary},
                  ]}
                  numberOfLines={5}>
                  {post.caption?.trim() || 'Text post'}
                </Text>
              </View>
            ) : (
              <Image
                source={{uri: post.thumbnailUrl || post.image || post.mediaUrl}}
                style={styles.postImage}
                resizeMethod="resize"
              />
            )}
          </View>
        </Pressable>
      ))}
    </View>
  );
});
