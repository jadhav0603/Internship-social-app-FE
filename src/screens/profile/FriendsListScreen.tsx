import React, {useCallback, useState} from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {useFocusEffect, useNavigation, useRoute} from '@react-navigation/native';
import {type NativeStackNavigationProp} from '@react-navigation/native-stack';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Svg, {Path} from 'react-native-svg';
import {type RootStackParamList} from '../../navigation/RootNavigator';
import {type FriendsListRouteParams} from '../../navigation/routeParams';
import {
  fetchFriendList,
  fetchMutualFriends,
  unfriendUser,
  resolveFriendshipState,
  type MutualFriendUser,
} from '../../services/friends';
import {Colors} from '../../theme';
import {styles} from './FriendsListScreen.style';

const BackIcon = () => (
  <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
    <Path
      d="M15 18l-6-6 6-6"
      stroke={Colors.text.primary}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

type UserItem = MutualFriendUser & {
  isFriend?: boolean; // Resolved dynamically for non-own lists
};

export const FriendsListScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute();
  const {userId, type, title} = route.params as FriendsListRouteParams;

  const [users, setUsers] = useState<UserItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Unfriend Modal State
  const [showUnfriendModal, setShowUnfriendModal] = useState(false);
  const [processingUnfriend, setProcessingUnfriend] = useState(false);
  const [userToUnfriend, setUserToUnfriend] = useState<UserItem | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      let items: MutualFriendUser[] = [];
      if (type === 'mutual' && userId) {
        const result = await fetchMutualFriends(userId, 1, 50);
        items = result.items;
      } else {
        const result = await fetchFriendList(userId, 1, 50);
        items = result.items;
      }

      // If we are viewing someone else's friend list, we might not be friends with everyone.
      // But if it's our own list OR a mutual friends list, we are friends with all of them.
      const isOwnList = !userId;
      const areAllFriends = isOwnList || type === 'mutual';

      const enrichedItems = await Promise.all(
        items.map(async item => {
          if (areAllFriends) {
            return {...item, isFriend: true};
          }
          try {
            const state = await resolveFriendshipState(item.id);
            return {...item, isFriend: state.state === 'friends'};
          } catch {
            return {...item, isFriend: false};
          }
        }),
      );

      setUsers(enrichedItems);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load list.');
    } finally {
      setLoading(false);
    }
  }, [userId, type]);

  useFocusEffect(
    useCallback(() => {
      void loadData();
    }, [loadData]),
  );

  const handleUserPress = (targetUser: UserItem) => {
    navigation.navigate('UserProfile', {
      userId: targetUser.id,
      source: 'internal',
    });
  };

  const confirmUnfriend = (targetUser: UserItem) => {
    setUserToUnfriend(targetUser);
    setShowUnfriendModal(true);
  };

  const handleConfirmUnfriend = async () => {
    if (!userToUnfriend) return;
    setProcessingUnfriend(true);
    try {
      await unfriendUser(userToUnfriend.id);
      // Remove them from the list if it's a mutual/own friend list, 
      // or just update their status to not friend.
      if (!userId || type === 'mutual') {
        setUsers(prev => prev.filter(u => u.id !== userToUnfriend.id));
      } else {
        setUsers(prev =>
          prev.map(u => (u.id === userToUnfriend.id ? {...u, isFriend: false} : u)),
        );
      }
    } catch (e) {
      // ignore
    } finally {
      setProcessingUnfriend(false);
      setShowUnfriendModal(false);
      setUserToUnfriend(null);
    }
  };

  const renderItem = useCallback(
    ({item}: {item: UserItem}) => {
      return (
        <View style={styles.itemContainer}>
          <TouchableOpacity
            style={styles.userInfo}
            activeOpacity={0.8}
            onPress={() => handleUserPress(item)}>
            <View style={styles.avatarContainer}>
              {item.photoURL ? (
                <Image source={{uri: item.photoURL}} style={styles.avatar} />
              ) : (
                <View style={[styles.avatar, styles.avatarFallback]}>
                  <Text style={styles.avatarFallbackText}>
                    {(item.displayName || item.email || 'U').charAt(0).toUpperCase()}
                  </Text>
                </View>
              )}
            </View>
            <View>
              <Text style={styles.nameText}>{item.displayName || 'Unknown'}</Text>
              <Text style={styles.emailText}>{item.email}</Text>
            </View>
          </TouchableOpacity>

          <View style={styles.actionButtonWrap}>
            {item.isFriend ? (
              <TouchableOpacity
                style={styles.unfriendButton}
                onPress={() => confirmUnfriend(item)}>
                <Text style={styles.unfriendButtonText}>Unfriend</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={styles.addFriendButton}
                onPress={() => handleUserPress(item)}>
                <Text style={styles.addFriendButtonText}>View</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      );
    },
    [handleUserPress],
  );

  return (
    <View style={styles.root}>
      <View style={[styles.header, {paddingTop: insets.top}]}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
          hitSlop={{top: 10, bottom: 10, left: 10, right: 10}}>
          <BackIcon />
        </TouchableOpacity>
        <Text style={styles.title}>
          {title || (type === 'mutual' ? 'Mutual Friends' : 'Friends')}
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      {loading ? (
        <View style={styles.stateWrap}>
          <ActivityIndicator color={Colors.accent.purple} size="small" />
        </View>
      ) : error ? (
        <View style={styles.stateWrap}>
          <Text style={styles.stateText}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={loadData}>
            <Text style={styles.retryButtonText}>Try Again</Text>
          </TouchableOpacity>
        </View>
      ) : users.length === 0 ? (
        <View style={styles.stateWrap}>
          <Text style={styles.stateText}>No users found.</Text>
        </View>
      ) : (
        <FlatList
          data={users}
          keyExtractor={item => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
        />
      )}

      {/* ─── Unfriend Confirmation Modal ─────────────── */}
      {showUnfriendModal ? (
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalIconWrap}>
              <View style={styles.modalIconBg}>
                <Text style={styles.modalIconText}>✕</Text>
              </View>
            </View>
            <Text style={styles.modalTitle}>Unfriend</Text>
            <Text style={styles.modalBody}>
              Are you sure you want to remove{' '}
              <Text style={styles.modalHighlight}>
                {userToUnfriend?.displayName || 'this user'}
              </Text>{' '}
              from your friends?
            </Text>
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setShowUnfriendModal(false)}
                disabled={processingUnfriend}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.modalConfirmBtn,
                  processingUnfriend && styles.modalConfirmBtnDisabled,
                ]}
                onPress={handleConfirmUnfriend}
                disabled={processingUnfriend}>
                {processingUnfriend ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={styles.modalConfirmText}>Unfriend</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      ) : null}
    </View>
  );
};
