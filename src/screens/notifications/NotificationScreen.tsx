import React, {useCallback, useMemo, useState} from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {type NativeStackNavigationProp} from '@react-navigation/native-stack';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Svg, {Path} from 'react-native-svg';
import {navigateToPostComment, type RootStackParamList} from '../../navigation/RootNavigator';
import {Colors} from '../../theme/colors';
import {
  fetchIncomingFriendRequests,
  respondToFriendRequest,
  type FriendRequestItem,
} from '../../services/friends';
import {useNotificationStore} from '../../store/notificationStore';
import {styles} from './NotificationScreen.styles';

type NotificationFilter = 'all' | 'activity' | 'requests';

type NotificationItem = {
  id: string;
  type: 'friend_request';
  requestId: string;
  user: {
    id: string;
    name: string;
    avatar: string;
  };
  content: string;
  time: string;
  isRead: boolean;
  requestId?: string;
  postId?: string;
  commentId?: string;
};

const ACTIVITY_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'activity-like-1',
    type: 'like',
    user: {
      id: 'activity-user-1',
      name: 'Alice Johnson',
      avatar: 'https://i.pravatar.cc/150?u=alice',
    },
    content: 'liked your photo.',
    time: '2m',
    isRead: false,
    postId: 'demo-post-1',
  },
  {
    id: 'activity-mention-1',
    type: 'mention',
    user: {
      id: 'activity-user-2',
      name: 'Swapnil Patil',
      avatar: 'https://i.pravatar.cc/150?u=swapnil',
    },
    content: 'mentioned you in a comment.',
    time: '15m',
    isRead: false,
    postId: 'demo-post-1',
    commentId: 'demo-comment-1',
  },
];

const headerSpacerStyle = {width: 40};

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

const HeartFilledIcon = () => (
  <Svg width={16} height={16} viewBox="0 0 24 24" fill={Colors.like}>
    <Path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.41 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.41 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
  </Svg>
);

const CommentIcon = () => (
  <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
    <Path
      d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"
      stroke={Colors.text.primary}
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const UserPlusIcon = () => (
  <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
    <Path
      d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"
      stroke={Colors.accent.purple}
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M8.5 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z"
      stroke={Colors.accent.purple}
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"
      stroke={Colors.accent.purple}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M8.5 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z"
      stroke={Colors.accent.purple}
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M20 8v6M23 11h-6"
      stroke={Colors.accent.purple}
      strokeWidth={2}
      strokeLinecap="round"
    />
  </Svg>
);

const HeaderSpacer = () => <View style={headerSpacerStyle} />;

const NotificationSeparator = () => <View style={styles.separator} />;

const formatRelativeTime = (value: string) => {
  const timestamp = new Date(value).getTime();

  if (!Number.isFinite(timestamp)) {
    return 'now';
  }

  const elapsedMs = Date.now() - timestamp;
  const minutes = Math.max(1, Math.floor(elapsedMs / 60000));

  if (minutes < 60) {
    return `${minutes}m`;
  }

  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return `${hours}h`;
  }

  return `${Math.floor(hours / 24)}d`;
};

const toNotificationItem = (request: FriendRequestItem): NotificationItem | null => {
  if (!request.sender) {
    return null;
  }

  return {
    id: request.id,
    type: 'friend_request',
    requestId: request.id,
    user: {
      id: request.sender.id,
      name: request.sender.displayName || request.sender.email || 'Unknown user',
      avatar: request.sender.photoURL || '',
    },
    content: 'sent you a friend request.',
    time: formatRelativeTime(request.createdAt),
    isRead: false,
  };
};

const renderIcon = (type: NotificationType) => {
  switch (type) {
    case 'like':
      return <HeartFilledIcon />;
    case 'comment':
    case 'mention':
      return <CommentIcon />;
    case 'friend_request':
      return <UserPlusIcon />;
    default:
      return null;
  }
};

export const NotificationScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [activeFilter, setActiveFilter] = useState<'all' | 'activity' | 'requests'>('all');
  const [requestItems, setRequestItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [processingRequestIds, setProcessingRequestIds] = useState<Record<string, boolean>>({});
  const setPendingFriendRequestCount = useNotificationStore(
    state => state.setPendingFriendRequestCount,
  );
  const decrementPendingFriendRequestCount = useNotificationStore(
    state => state.decrementPendingFriendRequestCount,
  );

  const loadIncomingRequests = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetchIncomingFriendRequests(1, 50);
      const mapped = response.items
        .map(toNotificationItem)
        .filter((item): item is NotificationItem => Boolean(item));

      setRequestItems(mapped);
      setPendingFriendRequestCount(response.total || mapped.length);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Unable to load notifications right now.',
      );
      setPendingFriendRequestCount(0);
    } finally {
      setLoading(false);
    }
  }, [setPendingFriendRequestCount]);

  useFocusEffect(
    useCallback(() => {
      loadIncomingRequests().catch(() => {});
    }, [loadIncomingRequests]),
  );

  const filteredNotifications = useMemo(() => {
    if (activeFilter === 'activity') {
      return [];
    }

    return items;
  }, [activeFilter, items]);

  const handleRequestAction = useCallback(
    async (requestId: string, action: 'accept' | 'reject') => {
      setProcessingRequestIds(current => ({...current, [requestId]: true}));

      try {
        await respondToFriendRequest(requestId, action);
        setRequestItems(current => current.filter(item => item.requestId !== requestId));
        decrementPendingFriendRequestCount();
      } catch (requestError) {
        setError(
          requestError instanceof Error
            ? requestError.message
            : 'Unable to complete friend request action.',
        );
      } finally {
        setProcessingRequestIds(current => {
          const next = {...current};
          delete next[requestId];
          return next;
        });
      }
    },
    [decrementPendingFriendRequestCount],
  );

  const filteredNotifications = useMemo(() => {
    if (activeFilter === 'activity') {
      return ACTIVITY_NOTIFICATIONS;
    }

    if (activeFilter === 'requests') {
      return requestItems;
    }

    return [...requestItems, ...ACTIVITY_NOTIFICATIONS];
  }, [activeFilter, requestItems]);

  const renderItem = useCallback(
    ({item}: {item: NotificationItem}) => {
      const isProcessing = Boolean(item.requestId && processingRequestIds[item.requestId]);

        const handlePress = () => {
        if (item.type === 'friend_request') {
          navigation.navigate('UserProfile', {
            userId: item.user.id,
            source: 'internal',
          });
          return;
        }

        navigateToPostComment({
          postId: item.postId,
          commentId: item.commentId,
          title: 'Post',
        });
      };

      return (
        <TouchableOpacity
          activeOpacity={0.84}
          onPress={handlePress}
          disabled={item.type !== 'friend_request' && !item.postId}
          style={[styles.itemContainer, !item.isRead && styles.unreadItem]}>
          <View style={styles.avatarContainer}>
            {item.user.avatar ? (
              <Image source={{uri: item.user.avatar}} style={styles.avatar} />
            ) : (
              <View style={[styles.avatar, styles.avatarFallback]}>
                <Text style={styles.avatarFallbackText}>
                  {item.user.name.charAt(0).toUpperCase()}
                </Text>
              </View>
            )}
            <View style={styles.iconBadge}>{renderIcon(item.type)}</View>
          </View>

          <View style={styles.contentContainer}>
            <Text style={styles.text}>
              <Text style={styles.nameText}>{item.user.name}</Text> {item.content}
            </Text>
            <Text style={styles.timeText}>{item.time}</Text>
          </View>

          {item.type === 'friend_request' ? (
            <View style={styles.actionButtons}>
              <TouchableOpacity
                style={[styles.acceptButton, isProcessing && styles.disabledActionButton]}
                onPress={() => item.requestId && handleRequestAction(item.requestId, 'accept')}
                disabled={isProcessing}>
                <Text style={styles.acceptButtonText}>
                  {isProcessing ? '...' : 'Accept'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.declineButton, isProcessing && styles.disabledActionButton]}
                onPress={() => item.requestId && handleRequestAction(item.requestId, 'reject')}
                disabled={isProcessing}>
                <Text style={styles.declineButtonText}>Decline</Text>
              </TouchableOpacity>
            </View>
          ) : null}
        </TouchableOpacity>
      );
    },
    [handleRequestAction, navigation, processingRequestIds],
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
        <Text style={styles.title}>Notifications</Text>
        <HeaderSpacer />
      </View>

      <View style={styles.chipsContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsScroll}>
          <TouchableOpacity
            style={[styles.chip, activeFilter === 'all' && styles.activeChip]}
            onPress={() => setActiveFilter('all')}>
            <Text style={[styles.chipText, activeFilter === 'all' && styles.activeChipText]}>
              All
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.chip, activeFilter === 'activity' && styles.activeChip]}
            onPress={() => setActiveFilter('activity')}>
            <Text
              style={[styles.chipText, activeFilter === 'activity' && styles.activeChipText]}>
              Interactions
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.chip, activeFilter === 'requests' && styles.activeChip]}
            onPress={() => setActiveFilter('requests')}>
            <Text
              style={[styles.chipText, activeFilter === 'requests' && styles.activeChipText]}>
              Friend Requests
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      {loading ? (
        <View style={styles.stateWrap}>
          <ActivityIndicator color={Colors.accent.purple} size="small" />
          <Text style={styles.stateText}>Loading notifications...</Text>
        </View>
      ) : error ? (
        <View style={styles.stateWrap}>
          <Text style={styles.stateText}>{error}</Text>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={() => loadIncomingRequests().catch(() => {})}>
            <Text style={styles.retryButtonText}>Try Again</Text>
          </TouchableOpacity>
        </View>
      ) : filteredNotifications.length === 0 ? (
        <View style={styles.stateWrap}>
          <Text style={styles.stateText}>No notifications to show.</Text>
        </View>
      ) : (
        <FlatList
          data={filteredNotifications}
          keyExtractor={item => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          ItemSeparatorComponent={NotificationSeparator}
        />
      )}
    </View>
  );
};
