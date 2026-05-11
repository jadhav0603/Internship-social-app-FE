import React, {useCallback, useEffect, useState} from 'react';
import {
  FlatList,
  StyleSheet,
  View,
  ListRenderItem,
  Text,
  ActivityIndicator,
  Pressable,
} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {socialApi} from '../../api/socialApi';
import {type User} from '../../types';
import {Spacing} from '../../theme/spacing';
import {Colors} from '../../theme/colors';
import {Fonts} from '../../theme/fonts';
import {StoryCircle} from '../stories/StoryCircle';
import {RootStackParamList} from '../../navigation/RootNavigator';

const ItemSeparator = () => <View style={styles.separator} />;

export const UserDiscoverRow: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      const data = await socialApi.getProfiles();
      console.log('[UserDiscoverRow] Fetched users:', data);
      setUsers(data);
    } catch (error) {
      console.error('[UserDiscoverRow] Failed to fetch users:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleUserPress = useCallback((user: User) => {
    // Navigate to profile screen
    // @ts-ignore - Assuming Profile screen takes userId or username
    navigation.navigate('Profile', {userId: user.id});
  }, [navigation]);

  const renderItem: ListRenderItem<User> = useCallback(
    ({item}) => (
      <StoryCircle
        // Mapping User to Story shape for StoryCircle reuse or I'll customize it
        story={{
          id: item.id,
          user: item,
          isViewed: false,
          previewUrl: '',
          hasActiveStory: false,
        }}
        onPress={() => handleUserPress(item)}
      />
    ),
    [handleUserPress],
  );

  if (loading) {
    return (
      <View style={styles.centerWrapper}>
        <ActivityIndicator color={Colors.accent.purple} size="small" />
      </View>
    );
  }

  if (!loading && users.length === 0) {
    return (
      <View style={styles.centerWrapper}>
        <Text style={styles.emptyText}>No users found</Text>
      </View>
    );
  }

  return (
    <View style={styles.wrapper}>
      <FlatList
        data={users}
        keyExtractor={item => item.id}
        renderItem={renderItem}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.content}
        ItemSeparatorComponent={ItemSeparator}
        removeClippedSubviews
        maxToRenderPerBatch={6}
        windowSize={5}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 6,
  },
  centerWrapper: {
    height: 100,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    paddingHorizontal: Spacing.screenPadding,
    paddingVertical: Spacing.sm,
  },
  separator: {
    width: 10,
  },
  emptyText: {
    color: Colors.text.tertiary,
    fontSize: Fonts.size.sm,
    fontWeight: Fonts.weight.medium,
  },
});
