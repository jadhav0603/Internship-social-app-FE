import React, {useCallback, useEffect, useState} from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import Svg, {Line, Path} from 'react-native-svg';
import {useTheme} from '../../context/ThemeContext';
import {RootStackParamList} from '../../navigation/RootNavigator';
import {
  type MutualFriendUser,
  sendFriendRequest,
  cancelOutgoingFriendRequest,
} from '../../services/friends';
import {useNotificationStore} from '../../store/notificationStore';
import {Colors} from '../../theme/colors';

type SuggestedUser = MutualFriendUser & {
  sent?: boolean;
  requestId?: string;
};

const CloseIcon = ({color}: {color: string}) => (
  <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
    <Line
      x1="18"
      y1="6"
      x2="6"
      y2="18"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
    />
    <Line
      x1="6"
      y1="6"
      x2="18"
      y2="18"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
    />
  </Svg>
);

const UserPlusIcon = () => (
  <Svg width={13} height={13} viewBox="0 0 24 24" fill="none">
    <Path
      d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"
      stroke="#FFFFFF"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M8.5 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z"
      stroke="#FFFFFF"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M20 8v6M23 11h-6"
      stroke="#FFFFFF"
      strokeWidth={2}
      strokeLinecap="round"
    />
  </Svg>
);

const CheckIcon = () => (
  <Svg width={13} height={13} viewBox="0 0 24 24" fill="none">
    <Path
      d="M20 6L9 17l-5-5"
      stroke={Colors.accent.purple}
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const CARD_WIDTH = 120;

type SuggestedCardProps = {
  user: SuggestedUser;
  onAddFriend: (userId: string) => void;
  onCancelRequest: (userId: string) => void;
  onPress: (user: SuggestedUser) => void;
  cardStyle?: object;
};

const SuggestedCard: React.FC<SuggestedCardProps> = ({
  user,
  onAddFriend,
  onCancelRequest,
  onPress,
  cardStyle,
}) => (
  <TouchableOpacity
    style={[styles.card, cardStyle]}
    activeOpacity={0.8}
    onPress={() => onPress(user)}>
    {user.photoURL ? (
      <Image source={{uri: user.photoURL}} style={styles.cardAvatar} />
    ) : (
      <View style={[styles.cardAvatar, styles.cardAvatarFallback]}>
        <Text style={styles.cardAvatarText}>
          {(user.displayName || 'U').charAt(0).toUpperCase()}
        </Text>
      </View>
    )}
    <Text style={styles.cardName} numberOfLines={1}>
      {user.displayName || 'User'}
    </Text>
    <TouchableOpacity
      style={[styles.addBtn, user.sent && styles.addBtnSent]}
      activeOpacity={0.8}
      onPress={() => user.sent ? onCancelRequest(user.id) : onAddFriend(user.id)}>
      {user.sent ? <CheckIcon /> : <UserPlusIcon />}
      <Text style={[styles.addBtnText, user.sent && styles.addBtnTextSent]}>
        {user.sent ? 'Requested' : 'Add'}
      </Text>
    </TouchableOpacity>
  </TouchableOpacity>
);

const ItemSeparator = () => <View style={styles.separator} />;

export const SuggestedUsersRow: React.FC = () => {
  const {isDarkMode} = useTheme();
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const setHasSentFriendRequest = useNotificationStore(
    s => s.setHasSentFriendRequest,
  );
  const [users, setUsers] = useState<SuggestedUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [dismissed, setDismissed] = useState(false);


  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const auth = (await import('@react-native-firebase/auth')).default;
        const token = await auth().currentUser?.getIdToken();
        if (!token) return;

        const {API_BASE_URL} = await import('../../config/api');
        const res = await fetch(
          `${API_BASE_URL}/friends/suggestions?page=1&limit=15`,
          {
            headers: {Authorization: `Bearer ${token}`},
          },
        );
        const json = await res.json();

        if (!cancelled && json.success && Array.isArray(json.data?.items)) {
          setUsers(json.data.items);
        }
      } catch {
        // silently fail — this row is supplemental
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleAddFriend = useCallback(
    async (userId: string) => {
      // Prevent duplicate requests for the same user
      const alreadySent = users.find(u => u.id === userId)?.sent;
      if (alreadySent) return;

      // Optimistic UI
      setUsers(prev =>
        prev.map(u => (u.id === userId ? {...u, sent: true} : u)),
      );

      try {
        const request = await sendFriendRequest(userId);
        setHasSentFriendRequest(true);
        // Store the requestId so we can cancel later
        setUsers(prev =>
          prev.map(u =>
            u.id === userId ? {...u, requestId: request.id} : u,
          ),
        );
      } catch {
        // Revert on failure
        setUsers(prev =>
          prev.map(u => (u.id === userId ? {...u, sent: false} : u)),
        );
      }
    },
    [users, setHasSentFriendRequest],
  );

  const handleCancelRequest = useCallback(
    async (userId: string) => {
      const user = users.find(u => u.id === userId);
      if (!user?.sent || !user?.requestId) return;

      // Optimistic UI — revert to "Add"
      setUsers(prev =>
        prev.map(u =>
          u.id === userId ? {...u, sent: false, requestId: undefined} : u,
        ),
      );

      try {
        await cancelOutgoingFriendRequest(user.requestId);
      } catch {
        // Revert on failure
        setUsers(prev =>
          prev.map(u =>
            u.id === userId
              ? {...u, sent: true, requestId: user.requestId}
              : u,
          ),
        );
      }
    },
    [users],
  );

  const handlePress = useCallback(
    (user: SuggestedUser) => {
      navigation.navigate('UserProfile', {
        userId: user.id,
        displayName: user.displayName,
      });
    },
    [navigation],
  );

  const renderItem: ListRenderItem<SuggestedUser> = useCallback(
    ({item}) => (
      <SuggestedCard
        user={item}
        onAddFriend={handleAddFriend}
        onCancelRequest={handleCancelRequest}
        onPress={handlePress}
      />
    ),
    [handleAddFriend, handleCancelRequest, handlePress],
  );

  if (dismissed || (!loading && users.length === 0)) {
    return null;
  }

  const dismissColor = isDarkMode ? Colors.text.secondary : 'rgba(11,13,18,0.64)';
  const wrapperStyle = [styles.wrapper, !isDarkMode ? styles.wrapperLight : null];
  const cardStyle = !isDarkMode ? styles.cardLight : undefined;
  const renderItem = ({item}: {item: SuggestedUser}) => (
    <SuggestedCard
      user={item}
      onAddFriend={handleAddFriend}
      onPress={handlePress}
      cardStyle={cardStyle}
    />
  );

  return (
    <View style={wrapperStyle}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>People you may know</Text>
        <TouchableOpacity
          style={styles.dismissBtn}
          onPress={() => setDismissed(true)}
          hitSlop={{top: 8, bottom: 8, left: 8, right: 8}}>
          <CloseIcon color={dismissColor} />
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator color={Colors.accent.purple} size="small" />
        </View>
      ) : (
        <FlatList
          data={users}
          keyExtractor={item => item.id}
          renderItem={renderItem}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          ItemSeparatorComponent={ItemSeparator}
          removeClippedSubviews
          maxToRenderPerBatch={6}
          windowSize={5}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 16,
    marginHorizontal: 12,
    marginVertical: 8,
    paddingTop: 12,
    paddingBottom: 8,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  wrapperLight: {
    backgroundColor: '#FFFFFF',
    borderColor: 'rgba(255,255,255,0.18)',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    marginBottom: 10,
  },
  headerTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text.primary,
    letterSpacing: 0.2,
  },
  dismissBtn: {
    padding: 4,
  },
  loadingWrap: {
    height: 140,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    paddingHorizontal: 14,
    paddingBottom: 4,
  },
  separator: {
    width: 10,
  },
  card: {
    width: CARD_WIDTH,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 12,
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  cardLight: {
    backgroundColor: '#FFFFFF',
    borderColor: 'rgba(255,255,255,0.16)',
  },
  cardAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    marginBottom: 8,
  },
  cardAvatarFallback: {
    backgroundColor: Colors.accent.purple + '44',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardAvatarText: {
    color: Colors.text.primary,
    fontSize: 20,
    fontWeight: '700',
  },
  cardName: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.text.primary,
    textAlign: 'center',
    marginBottom: 10,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.accent.purple,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  addBtnSent: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: Colors.accent.purple,
  },
  addBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  addBtnTextSent: {
    color: Colors.accent.purple,
  },
});
