import React, {useCallback, useMemo, useRef, useState} from 'react';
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
import {
  fetchIncomingFriendRequests,
  respondToFriendRequest,
  type FriendRequestItem,
} from '../../services/friends';
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type NotificationItem as ApiNotificationItem,
  type NotificationType as ApiNotificationType,
} from '../../services/notifications';
import {useNotificationStore} from '../../store/notificationStore';
import {Colors} from '../../theme/colors';
import {styles} from './NotificationScreen.styles';
import {
  loadSeenFriendRequestIds,
  saveSeenFriendRequestIds,
} from './notificationStorage';

type NotificationFilter = 'all' | 'unread' | 'activity' | 'requests';

type DisplayNotification = {
  id: string;
  type: ApiNotificationType | 'friend_request';
  requestId?: string;
  user: {id: string; name: string; avatar: string; firebaseUid?: string};
  content: string;
  postId?: string | null;
  commentId?: string | null;
  createdAt: string;
  time: string;
  isRead: boolean;
};

// ─── Icons ───────────────────────────────────────────────────────────────────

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
      d="M20 8v6M23 11h-6"
      stroke={Colors.accent.purple}
      strokeWidth={2}
      strokeLinecap="round"
    />
  </Svg>
);

const FriendAcceptedIcon = () => (
  <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
    <Path
      d="M20 6L9 17l-5-5"
      stroke={Colors.success}
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

// ─── Helpers ──────────────────────────────────────────────────────────────────

const HeaderSpacer = () => <View style={{width: 40}} />;
const NotificationSeparator = () => <View style={styles.separator} />;

const formatRelativeTime = (value: string) => {
  const timestamp = new Date(value).getTime();
  if (!Number.isFinite(timestamp)) {
    return 'now';
  }
  const minutes = Math.max(1, Math.floor((Date.now() - timestamp) / 60000));
  if (minutes < 60) {
    return `${minutes}m`;
  }
  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return `${hours}h`;
  }
  return `${Math.floor(hours / 24)}d`;
};

const getNotificationContent = (type: ApiNotificationType | 'friend_request'): string => {
  switch (type) {
    case 'like_post':
      return 'liked your post.';
    case 'like_comment':
      return 'liked your comment.';
    case 'comment':
      return 'commented on your post.';
    case 'comment_reply':
      return 'replied to your comment.';
    case 'comment_mention':
      return 'mentioned you in a comment.';
    case 'friend_request':
      return 'sent you a friend request.';
    case 'friend_accepted':
      return 'and you are now friends.';
    default:
      return 'interacted with you.';
  }
};

const INTERACTION_TYPES: ApiNotificationType[] = [
  'like_post',
  'like_comment',
  'comment',
  'comment_reply',
  'comment_mention',
];

const renderIcon = (type: ApiNotificationType | 'friend_request') => {
  switch (type) {
    case 'like_post':
    case 'like_comment':
      return <HeartFilledIcon />;
    case 'comment':
    case 'comment_reply':
    case 'comment_mention':
      return <CommentIcon />;
    case 'friend_request':
      return <UserPlusIcon />;
    case 'friend_accepted':
      return <FriendAcceptedIcon />;
    default:
      return null;
  }
};

const toDisplayNotification = (item: ApiNotificationItem): DisplayNotification => ({
  id: item.id,
  type: item.type,
  isRead: item.isRead,
  postId: item.postId,
  commentId: item.commentId,
  createdAt: item.createdAt,
  user: {
    id: item.actor?.id || '',
    name: item.actor?.displayName || 'Someone',
    avatar: item.actor?.photoURL || '',
    firebaseUid: item.actor?.firebaseUid,
  },
  content: getNotificationContent(item.type),
  time: formatRelativeTime(item.createdAt),
});

const fromFriendRequest = (request: FriendRequestItem): DisplayNotification | null => {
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
    createdAt: request.createdAt,
    time: formatRelativeTime(request.createdAt),
    isRead: false,
  };
};

const sortByNewest = (items: DisplayNotification[]) =>
  [...items].sort((left, right) => {
    const leftTime = new Date(left.createdAt).getTime();
    const rightTime = new Date(right.createdAt).getTime();
    const safeLeft = Number.isFinite(leftTime) ? leftTime : 0;
    const safeRight = Number.isFinite(rightTime) ? rightTime : 0;

    if (safeRight !== safeLeft) {
      return safeRight - safeLeft;
    }

    return right.id.localeCompare(left.id);
  });

// ─── Screen ───────────────────────────────────────────────────────────────────

export const NotificationScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [activeFilter, setActiveFilter] = useState<NotificationFilter>('all');
  const [requestItems, setRequestItems] = useState<DisplayNotification[]>([]);
  const [activityItems, setActivityItems] = useState<DisplayNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [processingRequestIds, setProcessingRequestIds] = useState<Record<string, boolean>>({});
  const [markingAllRead, setMarkingAllRead] = useState(false);

  // In-session set of IDs the user has already read — survives re-fetches within the same session
  const localReadIds = useRef<Set<string>>(new Set());

  const setPendingFriendRequestCount = useNotificationStore(
    state => state.setPendingFriendRequestCount,
  );
  const decrementPendingFriendRequestCount = useNotificationStore(
    state => state.decrementPendingFriendRequestCount,
  );
  const setUnreadNotificationCount = useNotificationStore(
    state => state.setUnreadNotificationCount,
  );
  const decrementUnreadNotificationCount = useNotificationStore(
    state => state.decrementUnreadNotificationCount,
  );

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const [friendRequestsResponse, notificationsResponse, seenIds] = await Promise.all([
        fetchIncomingFriendRequests(1, 50),
        fetchNotifications(1, 50),
        loadSeenFriendRequestIds(),
      ]);

      // Map friend requests — mark as read ONLY if explicitly marked via
      // mark-all-read (seenIds storage) or tapped individually (localReadIds).
      // Simply visiting the screen does NOT save them as seen.
      const mappedRequests = friendRequestsResponse.items
        .map(fromFriendRequest)
        .filter((item): item is DisplayNotification => Boolean(item))
        .map(item => ({
          ...item,
          isRead: seenIds.has(item.id) || localReadIds.current.has(item.id) ? true : item.isRead,
        }));

      const acceptedFriendNotifications = notificationsResponse.items
        .filter(item => item.type === 'friend_accepted')
        .map(toDisplayNotification)
        .map(item => ({
          ...item,
          isRead: localReadIds.current.has(item.id) ? true : item.isRead,
        }));

      const mergedRequestItems = sortByNewest([
        ...mappedRequests,
        ...acceptedFriendNotifications,
      ]);

      // Apply in-session read state to activity items as well
      const mappedActivity = notificationsResponse.items
        .filter(item => INTERACTION_TYPES.includes(item.type))
        .map(toDisplayNotification)
        .map(item => ({
          ...item,
          isRead: localReadIds.current.has(item.id) ? true : item.isRead,
        }));

      const sortedActivityItems = sortByNewest(mappedActivity);

      setRequestItems(mergedRequestItems);
      setActivityItems(sortedActivityItems);
      setPendingFriendRequestCount(friendRequestsResponse.total || mappedRequests.length);
      const unreadCount = [
        ...mergedRequestItems,
        ...sortedActivityItems,
      ].filter(i => !i.isRead).length;
      setUnreadNotificationCount(unreadCount);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : 'Unable to load notifications right now.',
      );
    } finally {
      setLoading(false);
    }
  }, [setPendingFriendRequestCount, setUnreadNotificationCount]);

  useFocusEffect(
    useCallback(() => {
      loadAll().catch(() => {});
    }, [loadAll]),
  );

  const filteredNotifications = useMemo(() => {
    if (activeFilter === 'activity') {
      return sortByNewest(activityItems);
    }
    if (activeFilter === 'requests') {
      // Pending requests first, then accepted
      const pending = requestItems.filter(n => n.type === 'friend_request');
      const accepted = requestItems.filter(n => n.type !== 'friend_request');
      return [...sortByNewest(pending), ...sortByNewest(accepted)];
    }
    if (activeFilter === 'unread') {
      const allItems = [...requestItems, ...activityItems];
      return sortByNewest(allItems.filter(n => !n.isRead));
    }
    return sortByNewest([...requestItems, ...activityItems]);
  }, [activeFilter, requestItems, activityItems]);

  // Global unread count (used for badge on Unread chip)
  const totalUnreadCount = useMemo(
    () => [...requestItems, ...activityItems].filter(n => !n.isRead).length,
    [requestItems, activityItems],
  );

  const unreadCount = useMemo(
    () => filteredNotifications.filter(n => !n.isRead).length,
    [filteredNotifications],
  );

  const handleRequestAction = useCallback(
    async (requestId: string, action: 'accept' | 'reject') => {
      setProcessingRequestIds(current => ({...current, [requestId]: true}));
      try {
        await respondToFriendRequest(requestId, action);
        if (action === 'accept') {
          setRequestItems(current =>
            current.map(item =>
              item.requestId === requestId
                ? {
                    ...item,
                    type: 'friend_accepted',
                    content: 'and you are now friends.',
                    isRead: true,
                  }
                : item,
            ),
          );
        } else {
          setRequestItems(current => current.filter(item => item.requestId !== requestId));
        }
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

  const handleItemPress = useCallback(
    async (item: DisplayNotification) => {
      // Mark as read on tap if unread
      if (!item.isRead) {
        if (item.type === 'friend_request') {
          // Friend requests have no API read-endpoint — persist to local storage
          localReadIds.current.add(item.id);
          saveSeenFriendRequestIds([item.id]).catch(() => {});
          setRequestItems(prev =>
            prev.map(n => (n.id === item.id ? {...n, isRead: true} : n)),
          );
          decrementUnreadNotificationCount();
        } else {
          try {
            await markNotificationRead(item.id);
            // Track in session so re-fetches preserve the read state
            localReadIds.current.add(item.id);
            setActivityItems(prev =>
              prev.map(n => (n.id === item.id ? {...n, isRead: true} : n)),
            );
            setRequestItems(prev =>
              prev.map(n => (n.id === item.id ? {...n, isRead: true} : n)),
            );
            decrementUnreadNotificationCount();
          } catch {
            // non-critical
          }
        }
      }

      if (item.type === 'friend_request' || item.type === 'friend_accepted') {
        navigation.navigate('UserProfile', {
          userId: item.user.id,
          source: 'internal',
        });
        return;
      }

      if (item.postId) {
        navigateToPostComment({
          postId: item.postId,
          commentId: item.commentId ?? undefined,
          title: 'Post',
        });
      }
    },
    [decrementUnreadNotificationCount, navigation],
  );

  const handleMarkAllRead = useCallback(async () => {
    if (markingAllRead) {
      return;
    }
    setMarkingAllRead(true);
    try {
      await markAllNotificationsRead();

      // Collect friend_request IDs NOW from current state (closure),
      // BEFORE any setState call — updater functions are async in React.
      const friendRequestIdsToSave = requestItems
        .filter(n => n.type === 'friend_request')
        .map(n => n.id);

      // Add all current IDs to in-session read set
      [...activityItems, ...requestItems].forEach(n =>
        localReadIds.current.add(n.id),
      );

      // Update state to reflect read status
      setActivityItems(prev => prev.map(n => ({...n, isRead: true})));
      setRequestItems(prev => prev.map(n => ({...n, isRead: true})));

      // Persist friend_request IDs to storage so they survive app restarts
      if (friendRequestIdsToSave.length > 0) {
        saveSeenFriendRequestIds(friendRequestIdsToSave).catch(() => {});
      }

      setUnreadNotificationCount(0);
    } catch {
      // non-critical
    } finally {
      setMarkingAllRead(false);
    }
  }, [markingAllRead, setUnreadNotificationCount, requestItems, activityItems]);

  const renderItem = useCallback(
    ({item}: {item: DisplayNotification}) => {
      const isProcessing = Boolean(
        item.requestId && processingRequestIds[item.requestId],
      );

      return (
        <TouchableOpacity
          activeOpacity={0.84}
          onPress={() => void handleItemPress(item)}
          disabled={item.type !== 'friend_request' && item.type !== 'friend_accepted' && !item.postId}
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
              <Text style={styles.nameText}>{item.user.name}</Text>{' '}
              {item.content}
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
          ) : item.type === 'friend_accepted' ? (
            <View style={styles.actionButtons}>
              <TouchableOpacity
                style={styles.acceptButton}
                onPress={() => void handleItemPress(item)}>
                <Text style={styles.acceptButtonText}>View Profile</Text>
              </TouchableOpacity>
            </View>
          ) : null}
        </TouchableOpacity>
      );
    },
    [handleItemPress, handleRequestAction, processingRequestIds],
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
        {/* Mark all read button – shown for all/activity/unread when there are unreads */}
        {unreadCount > 0 && activeFilter !== 'requests' ? (
          <TouchableOpacity
            onPress={() => void handleMarkAllRead()}
            disabled={markingAllRead}
            style={styles.markAllBtn}>
            {markingAllRead ? (
              <ActivityIndicator color={Colors.accent.purple} size="small" />
            ) : (
              <Text style={styles.markAllText}>Mark all read</Text>
            )}
          </TouchableOpacity>
        ) : (
          <HeaderSpacer />
        )}
      </View>

      <View style={styles.chipsContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsScroll}>
          {(['all', 'unread', 'activity', 'requests'] as NotificationFilter[]).map(filter => {
            const label =
              filter === 'all'
                ? 'All'
                : filter === 'unread'
                ? 'Unread'
                : filter === 'activity'
                ? 'Interactions'
                : 'Friend Requests';
            const showBadge = filter === 'unread' && totalUnreadCount > 0;
            return (
              <TouchableOpacity
                key={filter}
                style={[styles.chip, activeFilter === filter && styles.activeChip]}
                onPress={() => setActiveFilter(filter)}>
                <View style={styles.chipInner}>
                  <Text
                    style={[
                      styles.chipText,
                      activeFilter === filter && styles.activeChipText,
                    ]}>
                    {label}
                  </Text>
                  {showBadge && (
                    <View style={[
                      styles.chipBadge,
                      activeFilter === filter && styles.chipBadgeActive,
                    ]}>
                      <Text style={[
                        styles.chipBadgeText,
                        activeFilter === filter && styles.chipBadgeTextActive,
                      ]}>
                        {totalUnreadCount > 99 ? '99+' : totalUnreadCount}
                      </Text>
                    </View>
                  )}
                </View>
              </TouchableOpacity>
            );
          })}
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
            onPress={() => loadAll().catch(() => {})}>
            <Text style={styles.retryButtonText}>Try Again</Text>
          </TouchableOpacity>
        </View>
      ) : filteredNotifications.length === 0 ? (
        <View style={styles.stateWrap}>
          <Text style={styles.stateText}>
            {activeFilter === 'unread'
              ? "You're all caught up!"
              : 'No notifications to show.'}
          </Text>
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
