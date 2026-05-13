import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Modal,
  TextInput,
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
  type FriendListSort,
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

const SortIcon = () => (
  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
    <Path
      d="M4 7h16M7 12h10M10 17h4"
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

type ListTabType = 'friends' | 'mutual';

export const FriendsListScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute();
  const {userId, type, title} = route.params as FriendsListRouteParams;
  const isOwnList = !userId;

  const [users, setUsers] = useState<UserItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchText, setSearchText] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<FriendListSort>('latest');
  const [showSortSheet, setShowSortSheet] = useState(false);
  const [activeTab, setActiveTab] = useState<ListTabType>(
    !isOwnList && type === 'mutual' ? 'mutual' : 'friends',
  );
  const requestIdRef = useRef(0);

  // Unfriend Modal State
  const [showUnfriendModal, setShowUnfriendModal] = useState(false);
  const [processingUnfriend, setProcessingUnfriend] = useState(false);
  const [userToUnfriend, setUserToUnfriend] = useState<UserItem | null>(null);

  useEffect(() => {
    const trimmed = searchText.trim();
    if (trimmed.length < 2) {
      setDebouncedQuery('');
      return;
    }

    const timeout = setTimeout(() => {
      setDebouncedQuery(trimmed);
    }, 350);

    return () => clearTimeout(timeout);
  }, [searchText]);

  const loadData = useCallback(async () => {
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    setLoading(true);
    setError(null);

    try {
      let items: MutualFriendUser[] = [];
      if (activeTab === 'mutual' && userId) {
        const result = await fetchMutualFriends(userId, 1, 50, {
          q: debouncedQuery,
          sort: sortOrder,
        });
        items = result.items;
      } else if (activeTab === 'mutual' && !userId) {
        items = [];
      } else {
        const result = await fetchFriendList(userId, 1, 50, {
          q: debouncedQuery,
          sort: sortOrder,
        });
        items = result.items;
      }

      // If we are viewing someone else's friend list, we might not be friends with everyone.
      // But if it's our own list OR a mutual friends list, we are friends with all of them.
      const areAllFriends = isOwnList || activeTab === 'mutual';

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

      if (requestId !== requestIdRef.current) {
        return;
      }
      setUsers(enrichedItems);
    } catch (e) {
      if (requestId !== requestIdRef.current) {
        return;
      }
      setError(e instanceof Error ? e.message : 'Failed to load list.');
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [activeTab, debouncedQuery, isOwnList, sortOrder, userId]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData]),
  );

  const handleUserPress = useCallback((targetUser: UserItem) => {
    navigation.navigate('UserProfile', {
      userId: targetUser.id,
      source: 'internal',
    });
  }, [navigation]);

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
    } catch {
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
  const renderSeparator = useCallback(() => <View style={styles.separator} />, []);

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

      <View style={styles.controlsWrap}>
        {!isOwnList ? (
          <>
            <View style={styles.tabsWrap}>
              <TouchableOpacity
                style={styles.tabButton}
                onPress={() => setActiveTab('mutual')}
              >
                <Text
                  style={[
                    styles.tabText,
                    activeTab === 'mutual' ? styles.tabTextActive : styles.tabTextInactive,
                  ]}>
                  Mutual
                </Text>
              </TouchableOpacity>
            <TouchableOpacity
              style={styles.tabButton}
              onPress={() => setActiveTab('friends')}
            >
              <Text
                style={[
                  styles.tabText,
                  activeTab === 'friends' ? styles.tabTextActive : styles.tabTextInactive,
                ]}>
                Friends
              </Text>
            </TouchableOpacity>
            </View>
            <View style={styles.tabsUnderlineTrack}>
              <View style={styles.tabsUnderlineSegment}>
                {activeTab === 'mutual' ? <View style={styles.tabsUnderlineActive} /> : null}
              </View>
              <View style={styles.tabsUnderlineSegment}>
                {activeTab === 'friends' ? <View style={styles.tabsUnderlineActive} /> : null}
              </View>
            </View>
          </>
        ) : null}

        <View style={styles.searchRow}>
          <TextInput
            value={searchText}
            onChangeText={setSearchText}
            style={styles.searchInput}
            placeholder="Search friends"
            placeholderTextColor={Colors.text.secondary}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
          />
          <TouchableOpacity
            style={styles.sortIconButton}
            onPress={() => setShowSortSheet(true)}
            hitSlop={{top: 8, bottom: 8, left: 8, right: 8}}>
            <SortIcon />
          </TouchableOpacity>
        </View>
      </View>

      <Modal
        visible={showSortSheet}
        transparent
        animationType="slide"
        onRequestClose={() => setShowSortSheet(false)}>
        <View style={styles.bottomSheetOverlay}>
          <TouchableOpacity
            style={styles.bottomSheetBackdrop}
            activeOpacity={1}
            onPress={() => setShowSortSheet(false)}
          />
          <View style={styles.bottomSheetCard}>
            <Text style={styles.bottomSheetTitle}>Sort friends</Text>
            <TouchableOpacity
              style={styles.bottomSheetOption}
              onPress={() => {
                setSortOrder('latest');
                setShowSortSheet(false);
              }}>
              <View
                style={[
                  styles.optionCheckbox,
                  sortOrder === 'latest' && styles.optionCheckboxChecked,
                ]}>
                {sortOrder === 'latest' ? <View style={styles.optionCheckboxInner} /> : null}
              </View>
              <Text style={styles.bottomSheetOptionText}>Latest</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.bottomSheetOption}
              onPress={() => {
                setSortOrder('oldest');
                setShowSortSheet(false);
              }}>
              <View
                style={[
                  styles.optionCheckbox,
                  sortOrder === 'oldest' && styles.optionCheckboxChecked,
                ]}>
                {sortOrder === 'oldest' ? <View style={styles.optionCheckboxInner} /> : null}
              </View>
              <Text style={styles.bottomSheetOptionText}>Oldest</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.bottomSheetCancel}
              onPress={() => setShowSortSheet(false)}>
              <Text style={styles.bottomSheetCancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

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
          ItemSeparatorComponent={renderSeparator}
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
