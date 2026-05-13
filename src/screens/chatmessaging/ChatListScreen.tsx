import React, {useCallback, useMemo, useRef, useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Modal,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Svg, {Circle, Line, Path} from 'react-native-svg';
import {useTheme} from '../../context/ThemeContext';
import {
  type ChatConversationSummary,
  type ChatDirectoryUser,
  muteConversation,
  pinConversation,
} from '../../services/chatmessaging/chatApi';
import {colors, spacing} from '../../theme';
import {settingsStyles} from '../../styles/settingsStyles';

type ChatListScreenProps = {
  conversations: ChatConversationSummary[];
  users: ChatDirectoryUser[];
  loading: boolean;
  onBack: () => void;
  onRefresh: (options?: {silent?: boolean}) => void | Promise<void>;
  onOpenConversation: (params: {
    conversationId?: string;
    participantUserId?: string;
  }) => void;
  onConversationUpdate?: () => void;
  onUpdateConversationState?: (
    conversationId: string,
    updates: Partial<Pick<ChatConversationSummary, 'isPinned' | 'isMutedMessages'>>,
  ) => void;
  onDeleteConversation: (conversationId: string) => Promise<void>;
};

type RowItem =
  | {kind: 'section'; id: string; title: string}
  | {kind: 'conversation'; id: string; conversation: ChatConversationSummary}
  | {kind: 'friend'; id: string; user: ChatDirectoryUser};

type FilterType = 'unread' | 'recent' | 'friends';

const getSearchableName = (value?: string | null) => value?.toLowerCase().trim() || '';

const getDisplayName = (value?: string | null) => value?.trim() || 'Unknown user';

const formatMessageTime = (value?: string | null) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / 86400000);
  if (diffDays === 0) {
    return date.toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'});
  }
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return date.toLocaleDateString([], {weekday: 'short'});
  return date.toLocaleDateString([], {month: 'short', day: 'numeric'});
};

const getConversationActivityTime = (conversation: ChatConversationSummary) =>
  new Date(conversation.lastMessage?.createdAt || conversation.updatedAt).getTime();

// ── SVG Icons ────────────────────────────────────────────
const SearchIcon = ({color = 'rgba(255,255,255,0.4)'}: {color?: string}) => (
  <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
    <Circle cx="11" cy="11" r="8" stroke={color} strokeWidth={1.8} />
    <Line x1="21" y1="21" x2="16.65" y2="16.65" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
  </Svg>
);

const ChevronRightIcon = () => (
  <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
    <Path
      d="M9 18l6-6-6-6"
      stroke="rgba(255,255,255,0.45)"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const BackArrowIcon = () => (
  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
    <Path
      d="M15 19l-7-7 7-7"
      stroke={colors.textPrimary}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const FilterTab = ({
  type,
  label,
  badge,
  activeFilter,
  onPress,
}: {
  type: FilterType;
  label: string;
  badge?: number;
  activeFilter: FilterType;
  onPress: (type: FilterType) => void;
}) => {
  const active = activeFilter === type;

  return (
    <Pressable
      style={[styles.filterTab, active && styles.filterTabActive]}
      onPress={() => onPress(type)}>
      <Text style={[styles.filterText, active && styles.filterTextActive]}>
        {label}
      </Text>
      {badge ? (
        <View style={styles.filterBadge}>
          <Text style={styles.filterBadgeText}>{badge > 99 ? '99+' : badge}</Text>
        </View>
      ) : null}
    </Pressable>
  );
};

const PinIcon = () => (
  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
    <Path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z"
      stroke={colors.textPrimary} strokeWidth={1.8} strokeLinejoin="round" />
  </Svg>
);

const MuteIcon = () => (
  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
    <Path d="M11 5L6 9H2v6h4l5 4V5z" stroke={colors.textPrimary} strokeWidth={1.8} strokeLinejoin="round" />
    <Line x1="23" y1="9" x2="17" y2="15" stroke={colors.textPrimary} strokeWidth={1.8} strokeLinecap="round" />
    <Line x1="17" y1="9" x2="23" y2="15" stroke={colors.textPrimary} strokeWidth={1.8} strokeLinecap="round" />
  </Svg>
);

const RowPinIcon = () => (
  <Svg width={12} height={12} viewBox="0 0 24 24" fill="none">
    <Path
      d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z"
      fill={colors.accent}
      stroke={colors.accent}
      strokeWidth={1.4}
      strokeLinejoin="round"
    />
  </Svg>
);

const RowMuteIcon = () => (
  <Svg width={12} height={12} viewBox="0 0 24 24" fill="none">
    <Path
      d="M11 5L6 9H2v6h4l5 4V5z"
      stroke={colors.textMuted}
      strokeWidth={1.8}
      strokeLinejoin="round"
    />
    <Line
      x1="23"
      y1="9"
      x2="17"
      y2="15"
      stroke={colors.textMuted}
      strokeWidth={1.8}
      strokeLinecap="round"
    />
    <Line
      x1="17"
      y1="9"
      x2="23"
      y2="15"
      stroke={colors.textMuted}
      strokeWidth={1.8}
      strokeLinecap="round"
    />
  </Svg>
);

const TrashIcon = () => (
  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
    <Path
      d="M3 6h18"
      stroke="#FF5C5C"
      strokeWidth={1.8}
      strokeLinecap="round"
    />
    <Path
      d="M8 6V4a1 1 0 011-1h6a1 1 0 011 1v2M6 6l1 14a2 2 0 002 2h6a2 2 0 002-2l1-14M10 11v6M14 11v6"
      stroke="#FF5C5C"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const ChatListScreen = ({
  conversations,
  users,
  loading,
  onBack,
  onOpenConversation,
  onRefresh,
  onConversationUpdate,
  onUpdateConversationState,
  onDeleteConversation,
}: ChatListScreenProps) => {
  const {isDarkMode} = useTheme();
  const insets = useSafeAreaInsets();
  const searchInputRef = useRef<TextInput | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [activeFilter, setActiveFilter] = useState<FilterType>('recent');
  const [optionsVisible, setOptionsVisible] = useState(false);
  const [deleteConfirmVisible, setDeleteConfirmVisible] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [selectedConversation, setSelectedConversation] =
    useState<ChatConversationSummary | null>(null);
  const unreadChatsCount = conversations.filter(
    conversation => conversation.unreadCount > 0,
  ).length;

  const rows = useMemo(() => {
    const query = getSearchableName(searchQuery);
    const matchedConversations = conversations
      .filter(conversation => {
        const name = getDisplayName(
          conversation.otherParticipant.displayName,
        ).toLowerCase();
        const email = getSearchableName(conversation.otherParticipant.email);
        const matchesQuery = !query || name.includes(query) || email.includes(query);

        if (!matchesQuery) {
          return false;
        }

        if (activeFilter === 'unread') {
          return conversation.unreadCount > 0;
        }

        return activeFilter === 'recent';
      })
      .sort((left, right) => {
        if (activeFilter === 'recent' && Boolean(left.isPinned) !== Boolean(right.isPinned)) {
          return left.isPinned ? -1 : 1;
        }

        return getConversationActivityTime(right) - getConversationActivityTime(left);
      });
    const matchedFriends = users.filter(user => {
      const name = getDisplayName(user.displayName).toLowerCase();
      const email = getSearchableName(user.email);
      const matchesQuery = !query || name.includes(query) || email.includes(query);

      return matchesQuery && activeFilter === 'friends';
    });

    const items: RowItem[] = [];

    if (matchedConversations.length > 0) {
      items.push({kind: 'section', id: 'section-conversations', title: 'Chats'});
      matchedConversations.forEach(conversation => {
        items.push({
          kind: 'conversation',
          id: `conversation-${conversation.id}`,
          conversation,
        });
      });
    }

    if (matchedFriends.length > 0) {
      items.push({kind: 'section', id: 'section-friends', title: 'Friends'});
      matchedFriends.forEach(user => {
        items.push({
          kind: 'friend',
          id: `friend-${user.id}`,
          user,
        });
      });
    }

    return items;
  }, [activeFilter, conversations, searchQuery, users]);

  const toggleSearch = () => {
    setShowSearch(current => {
      const next = !current;
      if (!next) {
        setSearchQuery('');
      } else {
        setTimeout(() => searchInputRef.current?.focus(), 0);
      }
      return next;
    });
  };

  const searchToggleIconColor = showSearch
    ? isDarkMode
      ? '#FFFFFF'
      : '#0B0D12'
    : isDarkMode
      ? 'rgba(255,255,255,0.55)'
      : 'rgba(11,13,18,0.72)';

  const searchToggleButtonStyle = [
    styles.searchToggleButton,
    !isDarkMode ? styles.searchToggleButtonLight : null,
    showSearch ? styles.searchToggleButtonActive : null,
    showSearch && !isDarkMode ? styles.searchToggleButtonActiveLight : null,
  ];

  const handleLongPressConversation = (conversation: ChatConversationSummary) => {
    setSelectedConversation(conversation);
    setOptionsVisible(true);
  };

  const closeDeleteConfirm = () => {
    if (actionLoading) {
      return;
    }

    setDeleteConfirmVisible(false);
  };

  const confirmDeleteConversation = useCallback(async () => {
    if (!selectedConversation) {
      return;
    }

    setActionLoading(true);

    try {
      await onDeleteConversation(selectedConversation.id);
      setDeleteConfirmVisible(false);
      onConversationUpdate?.();
      await onRefresh({silent: true});
    } catch (error) {
      Alert.alert(
        'Error',
        error instanceof Error ? error.message : 'Could not delete chat.',
      );
    } finally {
      setActionLoading(false);
    }
  }, [onConversationUpdate, onDeleteConversation, onRefresh, selectedConversation]);

  const handleAction = useCallback(
    async (action: 'pin' | 'muteMessages' | 'delete') => {
      if (!selectedConversation) return;

      setOptionsVisible(false);

      try {
        if (action === 'pin') {
          setActionLoading(true);
          const result = await pinConversation(selectedConversation.id);
          const nextIsPinned = result.isPinned;
          setSelectedConversation(current =>
            current ? {...current, isPinned: nextIsPinned} : current,
          );
          onUpdateConversationState?.(selectedConversation.id, {
            isPinned: nextIsPinned,
          });
        } else if (action === 'muteMessages') {
          setActionLoading(true);
          const result = await muteConversation(selectedConversation.id, 'messages');
          const nextIsMuted = result.isMutedMessages;
          setSelectedConversation(current =>
            current ? {...current, isMutedMessages: nextIsMuted} : current,
          );
          onUpdateConversationState?.(selectedConversation.id, {
            isMutedMessages: nextIsMuted,
          });
        } else {
          setDeleteConfirmVisible(true);
          return;
        }

        onConversationUpdate?.();
      } catch (error) {
        Alert.alert('Error', error instanceof Error ? error.message : 'Action failed.');
      } finally {
        setActionLoading(false);
      }
    },
    [
      onConversationUpdate,
      onDeleteConversation,
      onRefresh,
      onUpdateConversationState,
      selectedConversation,
    ],
  );

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

      <View style={styles.background}>
        <View style={[styles.safeArea, {paddingTop: insets.top + 8}]}>
          <View style={styles.header}>
            <Pressable style={styles.backButton} onPress={onBack} hitSlop={8}>
              <BackArrowIcon />
            </Pressable>
            <Text style={styles.title}>Chats</Text>
            <Pressable
              style={searchToggleButtonStyle}
              onPress={toggleSearch}
              hitSlop={8}>
              <SearchIcon color={searchToggleIconColor} />
            </Pressable>
          </View>

          <View style={styles.searchContainer}>
            {showSearch ? (
              <View style={styles.searchInner}>
                <SearchIcon color="rgba(255,255,255,0.5)" />
                <TextInput
                  ref={searchInputRef}
                  style={styles.searchInput}
                  placeholder="Search chats and friends"
                  placeholderTextColor="rgba(255,255,255,0.4)"
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  autoFocus
                />
              </View>
            ) : null}

            <View style={styles.filterRow}>
              <FilterTab type="unread" label="Unread" badge={unreadChatsCount} activeFilter={activeFilter} onPress={setActiveFilter} />
              <FilterTab type="recent" label="Recent" activeFilter={activeFilter} onPress={setActiveFilter} />
              <FilterTab type="friends" label="Friends" activeFilter={activeFilter} onPress={setActiveFilter} />
            </View>
          </View>

          {loading || actionLoading ? (
            <View style={styles.loadingWrap}>
              <ActivityIndicator size="large" color="#7E7BFF" />
            </View>
          ) : (
            <FlatList
              data={rows}
              keyExtractor={item => item.id}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.listContent}
              renderItem={({item}) => {
                if (item.kind === 'section') {
                  return <Text style={styles.sectionTitle}>{item.title}</Text>;
                }

                if (item.kind === 'conversation') {
                  const {conversation} = item;
                  const other = conversation.otherParticipant;
                  const isUnread = conversation.unreadCount > 0;

                  return (
                    <Pressable
                      style={styles.rowCard}
                      onLongPress={() => handleLongPressConversation(conversation)}
                      onPress={() => onOpenConversation({conversationId: conversation.id})}>
                      <View style={styles.avatarWrap}>
                        <View style={styles.avatar}>
                          {other.photoURL ? (
                            <Image source={{uri: other.photoURL}} style={styles.avatarImage} />
                          ) : (
                            <Text style={styles.avatarText}>
                              {getDisplayName(other.displayName).charAt(0).toUpperCase()}
                            </Text>
                          )}
                        </View>
                      </View>

                      <View style={styles.body}>
                        <View style={styles.topRow}>
                          <View style={styles.nameRow}>
                            <Text style={[styles.name, isUnread && styles.nameUnread]}>
                              {getDisplayName(other.displayName)}
                            </Text>
                            {conversation.isPinned ? (
                              <View style={styles.statusIconWrap}>
                                <RowPinIcon />
                              </View>
                            ) : null}
                            {conversation.isMutedMessages ? (
                              <View style={styles.statusIconWrap}>
                                <RowMuteIcon />
                              </View>
                            ) : null}
                          </View>
                          <Text style={[styles.time, isUnread && styles.timeUnread]}>
                            {formatMessageTime(conversation.lastMessage?.createdAt)}
                          </Text>
                        </View>

                        <View style={styles.previewRow}>
                          <Text
                            style={[styles.preview, isUnread && styles.previewUnread]}
                            numberOfLines={1}>
                            {conversation.lastMessage?.textPreview || 'No messages yet'}
                          </Text>
                          {conversation.unreadCount > 0 ? (
                            <View style={styles.unreadBadge}>
                              <Text style={styles.unreadBadgeText}>
                                {conversation.unreadCount > 99
                                  ? '99+'
                                  : conversation.unreadCount}
                              </Text>
                            </View>
                          ) : null}
                          <ChevronRightIcon />
                        </View>
                      </View>
                    </Pressable>
                  );
                }

                const {user} = item;
                return (
                  <Pressable
                    style={styles.rowCard}
                    onPress={() =>
                      onOpenConversation({
                        participantUserId: user.id,
                        conversationId: user.existingConversationId || undefined,
                      })
                    }>
                    <View style={styles.avatarWrap}>
                      <View style={styles.avatarSecondary}>
                        {user.photoURL ? (
                          <Image source={{uri: user.photoURL}} style={styles.avatarImage} />
                        ) : (
                          <Text style={styles.avatarText}>
                            {getDisplayName(user.displayName).charAt(0).toUpperCase()}
                          </Text>
                        )}
                      </View>
                    </View>

                    <View style={styles.body}>
                      <View style={styles.topRow}>
                        <Text style={styles.name}>{getDisplayName(user.displayName)}</Text>
                      </View>
                      <View style={styles.previewRow}>
                        <Text style={styles.preview} numberOfLines={1}>
                          {user.existingConversationId ? 'Open conversation' : 'Start a conversation'}
                        </Text>
                        <ChevronRightIcon />
                      </View>
                    </View>
                  </Pressable>
                );
              }}
              ListEmptyComponent={
                <View style={styles.emptyState}>
                  <Text style={styles.emptyTitle}>
                    {searchQuery ? 'No matches found.' : 'No chats or friends yet.'}
                  </Text>
                  <Text style={styles.emptySubtitle}>
                    {searchQuery
                      ? 'Try searching for another name.'
                      : 'Once you have chats or friends, they will show here.'}
                  </Text>
                </View>
              }
            />
          )}
        </View>
      </View>

      <Modal
        visible={optionsVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setOptionsVisible(false)}>
        <Pressable style={styles.modalOverlay} onPress={() => setOptionsVisible(false)}>
          <View style={[styles.sheetContainer, {paddingBottom: insets.bottom + 16}]}>
            <View style={styles.sheetHandle} />
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>
                {getDisplayName(selectedConversation?.otherParticipant.displayName)}
              </Text>
              <Text style={styles.sheetSubtitle}>Manage conversation</Text>
            </View>

            <View style={styles.optionsList}>
              <Pressable style={styles.optionButton} onPress={() => handleAction('pin')}>
                <View style={styles.optionRow}>
                  <PinIcon />
                  <Text style={styles.optionText}>
                    {selectedConversation?.isPinned
                      ? 'Unpin conversation'
                      : 'Pin conversation'}
                  </Text>
                </View>
              </Pressable>
              <Pressable style={styles.optionButton} onPress={() => handleAction('muteMessages')}>
                <View style={styles.optionRow}>
                  <MuteIcon />
                  <Text style={styles.optionText}>
                    {selectedConversation?.isMutedMessages
                      ? 'Unmute notifications'
                      : 'Mute notifications'}
                  </Text>
                </View>
              </Pressable>
              <View style={styles.optionDivider} />
              <Pressable style={styles.optionButton} onPress={() => handleAction('delete')}>
                <View style={styles.optionRow}>
                  <TrashIcon />
                  <Text style={[styles.optionText, styles.optionTextDanger]}>
                    Delete chat
                  </Text>
                </View>
              </Pressable>
            </View>

            <Pressable style={styles.sheetCancel} onPress={() => setOptionsVisible(false)}>
              <Text style={styles.sheetCancelText}>Cancel</Text>
            </Pressable>
          </View>
        </Pressable>
      </Modal>

      <Modal
        visible={deleteConfirmVisible}
        transparent
        animationType="fade"
        onRequestClose={closeDeleteConfirm}>
        <View style={settingsStyles.popupBackdrop}>
          <View style={settingsStyles.popupCard}>
            <Text style={settingsStyles.popupTitle}>Delete chat</Text>
            <Text style={settingsStyles.popupMessage}>
              This removes the chat from your list and hides all current
              messages for you only.
            </Text>
            <View style={settingsStyles.popupButtonsRow}>
              <Pressable
                onPress={closeDeleteConfirm}
                style={[
                  settingsStyles.popupButton,
                  settingsStyles.popupCancelButton,
                ]}>
                <Text style={settingsStyles.popupCancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={confirmDeleteConversation}
                style={[
                  settingsStyles.popupButton,
                  settingsStyles.popupLogoutButton,
                ]}>
                <Text style={settingsStyles.popupLogoutText}>Delete</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {flex: 1, backgroundColor: colors.background},
  background: {flex: 1, backgroundColor: colors.background},
  safeArea: {flex: 1, paddingBottom: spacing.md, paddingHorizontal: spacing.md},
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
    paddingHorizontal: 4,
    gap: spacing.sm,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  title: {
    flex: 1,
    color: colors.textPrimary,
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  searchContainer: {
    marginBottom: spacing.md,
    paddingHorizontal: 4,
  },
  searchInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 46,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 16,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  searchInput: {
    flex: 1,
    color: colors.textPrimary,
    fontSize: 15,
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  filterTab: {
    minHeight: 34,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  filterTabActive: {
    backgroundColor: 'rgba(111, 169, 255, 0.16)',
    borderColor: 'rgba(111, 169, 255, 0.32)',
  },
  filterText: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  filterTextActive: {
    color: colors.textPrimary,
  },
  filterBadge: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    backgroundColor: colors.accent,
  },
  filterBadgeText: {
    color: '#000',
    fontSize: 10,
    fontWeight: '800',
  },
  searchToggleButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  searchToggleButtonLight: {
    backgroundColor: 'rgba(0,0,0,0.04)',
    borderColor: 'rgba(11,13,18,0.12)',
  },
  searchToggleButtonActive: {
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  searchToggleButtonActiveLight: {
    backgroundColor: 'rgba(11,13,18,0.10)',
  },
  loadingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContent: {
    paddingBottom: 110,
    gap: spacing.md,
  },
  sectionTitle: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
    paddingHorizontal: 6,
  },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  avatarWrap: {},
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(111, 169, 255, 0.15)',
  },
  avatarSecondary: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(45, 212, 255, 0.15)',
  },
  avatarText: {color: colors.textPrimary, fontSize: 20, fontWeight: '700'},
  avatarImage: {
    width: '100%',
    height: '100%',
    borderRadius: 26,
  },
  body: {flex: 1, gap: 3},
  topRow: {flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm},
  nameRow: {flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6},
  name: {flex: 1, color: colors.textPrimary, fontSize: 16, fontWeight: '600'},
  nameUnread: {fontWeight: '700'},
  time: {color: colors.textMuted, fontSize: 11},
  timeUnread: {color: colors.accent, fontWeight: '600'},
  statusIconWrap: {
    width: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewRow: {flexDirection: 'row', alignItems: 'center', gap: 6},
  preview: {flex: 1, color: colors.textSecondary, fontSize: 13, lineHeight: 18},
  previewUnread: {color: colors.textPrimary, fontWeight: '500'},
  metaText: {color: 'rgba(111, 169, 255, 0.8)', fontSize: 12, fontWeight: '500'},
  unreadBadge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accent,
    paddingHorizontal: 6,
  },
  unreadBadgeText: {
    color: '#000',
    fontSize: 10,
    fontWeight: '800',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xl,
    gap: spacing.sm,
  },
  emptyTitle: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  emptySubtitle: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    backgroundColor: '#1C1F2E',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingTop: 16,
    paddingHorizontal: spacing.lg,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: spacing.lg,
  },
  sheetHeader: {
    marginBottom: spacing.lg,
    alignItems: 'center',
  },
  sheetTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
  },
  sheetSubtitle: {
    color: 'rgba(255, 255, 255, 0.4)',
    fontSize: 13,
  },
  optionsList: {
    gap: 6,
  },
  optionButton: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  optionText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  optionTextDanger: {
    color: '#FF5C5C',
  },
  optionDivider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    marginVertical: 4,
  },
  sheetCancel: {
    marginTop: spacing.lg,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  sheetCancelText: {
    color: 'rgba(255, 255, 255, 0.4)',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default ChatListScreen;
