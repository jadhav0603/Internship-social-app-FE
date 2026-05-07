import React from 'react';
import {ActivityIndicator, Image, Text, View} from 'react-native';
import {Colors} from '../../theme';
import {type ProfileTabKey} from './ProfileTabs';
import {profilePostGridStyles as styles} from './ProfilePostGrid.style';

type ProfilePost = {
  id: string;
  image: string;
};

type ProfilePostGridProps = {
  loading: boolean;
  activeTab: ProfileTabKey;
  posts: ProfilePost[];
};

const TAB_TITLES: Record<Exclude<ProfileTabKey, 'grid'>, string> = {
  videos: 'Videos',
  tagged: 'Tagged',
};

export const ProfilePostGrid: React.FC<ProfilePostGridProps> = ({
  loading,
  activeTab,
  posts,
}) => {
  if (loading && posts.length === 0) {
    return (
      <View style={styles.loadingWrap}>
        <ActivityIndicator size="large" color={Colors.accent.purple} />
        <Text style={styles.loadingText}>Loading your profile</Text>
      </View>
    );
  }

  if (activeTab !== 'grid') {
    return (
      <View style={styles.placeholderCard}>
        <Text style={styles.placeholderTitle}>{TAB_TITLES[activeTab]} tab</Text>
        <Text style={styles.placeholderText}>
          This section is ready for real social activity when you add it.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.grid}>
      {posts.map((post, index) => (
        <View key={post.id} style={[styles.postTile, index % 3 === 1 ? styles.postTileRaised : null]}>
          <Image source={{uri: post.image}} style={styles.postImage} />
        </View>
      ))}
    </View>
  );
};
