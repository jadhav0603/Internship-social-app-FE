import React, {useCallback, useEffect, useState} from 'react';
import {
  FlatList,
  StyleSheet,
  View,
  ListRenderItem,
  ActivityIndicator,
} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {socialApi} from '../../api/socialApi';
import {type User} from '../../types';
import {Spacing} from '../../theme/spacing';
import {Colors} from '../../theme/colors';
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
      setUsers(data);
    } catch {
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleUserPress = useCallback((user: User) => {
    navigation.navigate('UserProfile', {
      userId: user.id,
      firebaseUid: user.firebaseUid,
      displayName: user.displayName || user.username,
    });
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
    return null;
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
});
