import React, { useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, Image, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import Svg, { Path } from 'react-native-svg';

import { Colors } from '../../theme/colors';
import { Fonts } from '../../theme/fonts';
import { Glass } from '../../theme/glass';
import { HEADER } from '../../global/constants';
import { styles } from './NotificationScreen.styles';

// ─────────────────────────────────────────────
//  MOCK DATA
// ─────────────────────────────────────────────
type NotificationType = 'like' | 'comment' | 'friend_request';

interface NotificationItem {
  id: string;
  type: NotificationType;
  user: {
    name: string;
    avatar: string;
  };
  content?: string; // For comment text or post preview
  time: string;
  isRead: boolean;
}

const MOCK_NOTIFICATIONS: NotificationItem[] = [
  {
    id: '1',
    type: 'like',
    user: {
      name: 'Alice Johnson',
      avatar: 'https://i.pravatar.cc/150?u=alice',
    },
    content: 'liked your photo.',
    time: '2m',
    isRead: false,
  },
  {
    id: '2',
    type: 'comment',
    user: {
      name: 'Bob Smith',
      avatar: 'https://i.pravatar.cc/150?u=bob',
    },
    content: 'commented: "This is amazing! 🔥"',
    time: '15m',
    isRead: false,
  },
  {
    id: '3',
    type: 'friend_request',
    user: {
      name: 'Charlie Davis',
      avatar: 'https://i.pravatar.cc/150?u=charlie',
    },
    content: 'sent you a friend request.',
    time: '1h',
    isRead: true,
  },
];

// ─────────────────────────────────────────────
//  ICONS
// ─────────────────────────────────────────────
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
  <Svg width={16} height={16} viewBox="0 0 24 24" fill={Colors.accent.pink}>
    <Path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
  </Svg>
);

const CommentIcon = () => (
  <Svg width={16} height={16} viewBox="0 0 24 24" fill={Colors.accent.teal}>
    <Path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
  </Svg>
);

const UserPlusIcon = () => (
  <Svg width={16} height={16} viewBox="0 0 24 24" fill={Colors.accent.purple}>
    <Path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
    <Path d="M8.5 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z" />
    <Path d="M20 8v6M23 11h-6" stroke={Colors.accent.purple} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"/>
  </Svg>
);

// ─────────────────────────────────────────────
//  SCREEN
// ─────────────────────────────────────────────
export const NotificationScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const [activeFilter, setActiveFilter] = useState<'all' | 'activity' | 'requests'>('all');

  const renderIcon = (type: NotificationType) => {
    switch (type) {
      case 'like':
        return <HeartFilledIcon />;
      case 'comment':
        return <CommentIcon />;
      case 'friend_request':
        return <UserPlusIcon />;
    }
  };

  const renderItem = ({ item }: { item: NotificationItem }) => {
    return (
      <View style={[styles.itemContainer, !item.isRead && styles.unreadItem]}>
        <View style={styles.avatarContainer}>
          <Image source={{ uri: item.user.avatar }} style={styles.avatar} />
          <View style={styles.iconBadge}>{renderIcon(item.type)}</View>
        </View>

        <View style={styles.contentContainer}>
          <Text style={styles.text}>
            <Text style={styles.nameText}>{item.user.name}</Text> {item.content}
          </Text>
          <Text style={styles.timeText}>{item.time}</Text>
        </View>

        {item.type === 'friend_request' && (
          <View style={styles.actionButtons}>
            <TouchableOpacity style={styles.acceptButton}>
              <Text style={styles.acceptButtonText}>Accept</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.declineButton}>
              <Text style={styles.declineButtonText}>Decline</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    );
  };

  const filteredNotifications = MOCK_NOTIFICATIONS.filter((item) => {
    if (activeFilter === 'all') return true;
    if (activeFilter === 'requests') return item.type === 'friend_request';
    if (activeFilter === 'activity') return item.type !== 'friend_request';
    return true;
  });

  return (
    <View style={styles.root}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top }]}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <BackIcon />
        </TouchableOpacity>
        <Text style={styles.title}>Notifications</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Chips */}
      <View style={styles.chipsContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsScroll}>
          <TouchableOpacity
            style={[styles.chip, activeFilter === 'all' && styles.activeChip]}
            onPress={() => setActiveFilter('all')}>
            <Text style={[styles.chipText, activeFilter === 'all' && styles.activeChipText]}>All</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.chip, activeFilter === 'activity' && styles.activeChip]}
            onPress={() => setActiveFilter('activity')}>
            <Text style={[styles.chipText, activeFilter === 'activity' && styles.activeChipText]}>Interactions</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.chip, activeFilter === 'requests' && styles.activeChip]}
            onPress={() => setActiveFilter('requests')}>
            <Text style={[styles.chipText, activeFilter === 'requests' && styles.activeChipText]}>Friend Requests</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      {/* List */}
      <FlatList
        data={filteredNotifications}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
      />
    </View>
  );
};
