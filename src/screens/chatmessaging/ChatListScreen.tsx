import React, {useCallback, useMemo, useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Svg, {Circle, Line, Path, Polyline} from 'react-native-svg';
import {
  type ChatConversationSummary,
  type ChatDirectoryUser,
  clearConversation,
  muteConversation,
  pinConversation,
} from '../../services/chatmessaging/chatApi';
import {colors, spacing} from '../../theme';

type FilterType = 'unread' | 'recent' | 'friends' | 'all';

type ChatListItem =
  | {kind: 'conversation'; id: string; conversation: ChatConversationSummary}
  | {kind: 'user'; id: string; user: ChatDirectoryUser};

type ChatListScreenProps = {
  conversations: ChatConversationSummary[];
  users: ChatDirectoryUser[];
  loading: boolean;
  onBack: () => void;
  onRefresh: () => void;
  onOpenConversation: (params: {
    conversationId?: string;
    participantUserId?: string;
  }) => void;
  onConversationUpdate?: () => void;
};

const getParticipantLabel = (participant?: {
  displayName?: string | null;
  email?: string | null;
}) => participant?.displayName || participant?.email || 'Unknown user';

const getSearchableName = (value?: string | null) => value?.toLowerCase().trim() || '';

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

// ── SVG Icons ────────────────────────────────────────────
const SearchIcon = () => (
  <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
    <Circle cx="11" cy="11" r="8" stroke="rgba(255,255,255,0.4)" strokeWidth={1.8} />
    <Line x1="21" y1="21" x2="16.65" y2="16.65" stroke="rgba(255,255,255,0.4)" strokeWidth={1.8} strokeLinecap="round" />
  </Svg>
);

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

const PhoneMuteIcon = () => (
  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
    <Path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 013.07 9.11a19.79 19.79 0 01-3.07-8.67A2 2 0 012 .5h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L6.09 8.28A16 16 0 0015.71 17.9l1.16-1.16a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z"
      stroke={colors.textPrimary} strokeWidth={1.8} strokeLinejoin="round" />
    <Line x1="17" y1="7" x2="23" y2="1" stroke={colors.textPrimary} strokeWidth={1.8} strokeLinecap="round" />
    <Line x1="23" y1="7" x2="17" y2="1" stroke={colors.textPrimary} strokeWidth={1.8} strokeLinecap="round" />
  </Svg>
);

const TrashIcon = () => (
  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
    <Polyline points="3 6 5 6 21 6" stroke="#FF5C5C" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6M10 11v6M14 11v6M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2"
      stroke="#FF5C5C" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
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
}) => (
  <Pressable
    style={[styles.filterTab, activeFilter === type && styles.filterTabActive]}
    onPress={() => onPress(type)}>
    <View style={styles.filterTabInner}>
      <Text style={[styles.filterTabText, activeFilter === type && styles.filterTabTextActive]}>
        {label}
      </Text>
      {badge != null && badge > 0 ? (
        <View style={styles.filterBadge}>
          <Text style={styles.filterBadgeText}>{badge > 99 ? '99+' : badge}</Text>
        </View>
      ) : null}
    </View>
    {activeFilter === type && <View style={styles.filterUnderline} />}
  </Pressable>
);

const ChatListScreen = ({
  conversations,
  users,
  loading,
  onOpenConversation,
  onRefresh,
  onConversationUpdate,
}: ChatListScreenProps) => {
  const insets = useSafeAreaInsets();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<FilterType>('recent');
  const [optionsVisible, setOptionsVisible] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [selectedItem, setSelectedItem] = useState<{
    id: string;
    name: string;
    type: 'conversation' | 'user';
  } | null>(null);

  // ── Derived counts for badges ───────────────────────────
  const unreadCount = useMemo(
    () => conversations.reduce((sum, c) => sum + (c.unreadCount || 0), 0),
    [conversations],
  );

  const filteredItems = useMemo(() => {
    const query = getSearchableName(searchQuery);
    const items: ChatListItem[] = [];

    if (activeFilter === 'unread') {
      conversations
        .filter(conv => {
          const name = getSearchableName(getParticipantLabel(conv.otherParticipant));
          return conv.unreadCount > 0 && (!query || name.includes(query));
        })
        .sort((a, b) => {
          const at = a.lastMessage?.createdAt || a.updatedAt;
          const bt = b.lastMessage?.createdAt || b.updatedAt;
          return new Date(bt).getTime() - new Date(at).getTime();
        })
        .forEach(conv =>
          items.push({kind: 'conversation', id: `conversation-${conv.id}`, conversation: conv}),
        );
      return items;
    }

    if (activeFilter === 'recent') {
      // Only show conversations that have at least one message, sorted by latest
      conversations
        .filter(conv => {
          const name = getSearchableName(getParticipantLabel(conv.otherParticipant));
          return conv.lastMessage !== null && (!query || name.includes(query));
        })
        .sort((a, b) => {
          const at = a.lastMessage?.createdAt || a.updatedAt;
          const bt = b.lastMessage?.createdAt || b.updatedAt;
          return new Date(bt).getTime() - new Date(at).getTime();
        })
        .forEach(conv =>
          items.push({kind: 'conversation', id: `conversation-${conv.id}`, conversation: conv}),
        );
      return items;
    }

    if (activeFilter === 'friends' || activeFilter === 'all') {
      users
        .filter(user => {
          const name = getSearchableName(getParticipantLabel(user));
          return !query || name.includes(query);
        })
        .forEach(user =>
          items.push({kind: 'user', id: `user-${user.id}`, user}),
        );
      return items;
    }

    return items;
  }, [conversations, users, searchQuery, activeFilter]);

  const handleLongPress = (item: ChatListItem) => {
    if (item.kind === 'conversation') {
      const {conversation} = item;
      setSelectedItem({
        id: conversation.id,
        name: getParticipantLabel(conversation.otherParticipant),
        type: 'conversation',
      });
    } else if (item.kind === 'user') {
      const {user} = item;
      if (!user.existingConversationId) return; // no conversation yet, nothing to manage
      setSelectedItem({
        id: user.existingConversationId,
        name: getParticipantLabel(user),
        type: 'conversation',
      });
    }
    setOptionsVisible(true);
  };

  const handleAction = useCallback(
    async (action: 'pin' | 'muteMessages' | 'muteCalls' | 'delete') => {
      if (!selectedItem) return;
      setOptionsVisible(false);
      setActionLoading(true);
      try {
        if (action === 'pin') {
          await pinConversation(selectedItem.id);
          Alert.alert('Pinned', `${selectedItem.name} has been pinned.`);
        } else if (action === 'muteMessages') {
          await muteConversation(selectedItem.id, 'messages');
          Alert.alert('Muted', `Messages from ${selectedItem.name} are muted.`);
        } else if (action === 'muteCalls') {
          await muteConversation(selectedItem.id, 'calls');
          Alert.alert('Muted', `Calls from ${selectedItem.name} are muted.`);
        } else if (action === 'delete') {
          Alert.alert(
            'Delete Chat',
            `This will clear your chat history with ${selectedItem.name}. This cannot be undone.`,
            [
              {text: 'Cancel', style: 'cancel'},
              {
                text: 'Delete',
                style: 'destructive',
                onPress: async () => {
                  setActionLoading(true);
                  try {
                    await clearConversation(selectedItem.id);
                    onConversationUpdate?.();
                    onRefresh?.();
                  } catch (err) {
                    Alert.alert('Error', err instanceof Error ? err.message : 'Could not delete chat.');
                  } finally {
                    setActionLoading(false);
                  }
                },
              },
            ],
          );
          setActionLoading(false);
          return;
        }
        onRefresh?.();
      } catch (err) {
        Alert.alert('Error', err instanceof Error ? err.message : 'Action failed.');
      } finally {
        setActionLoading(false);
      }
    },
    [selectedItem, onConversationUpdate, onRefresh],
  );



  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

      <LinearGradient
        colors={['#090A0F', '#111525', '#0D0D0F']}
        start={{x: 0, y: 0}}
        end={{x: 1, y: 1}}
        style={styles.background}>
        <View style={styles.glowPrimary} />
        <View style={styles.glowSecondary} />
        <View style={styles.overlay}>
          {/* Proper notch-aware padding using insets */}
          <View style={[styles.safeArea, {paddingTop: insets.top + 12}]}>
            <View style={styles.card}>
              <View style={styles.header}>
                <Text style={styles.titleCentered}>Chats</Text>
              </View>

              <View style={styles.searchContainer}>
                <View style={styles.searchInner}>
                  <SearchIcon />
                  <TextInput
                    style={styles.searchInput}
                    placeholder="Search messages or people..."
                    placeholderTextColor="rgba(255, 255, 255, 0.4)"
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                  />
                </View>
              </View>

              <View style={styles.filterRow}>
                <FilterTab type="unread" label="Unread" badge={unreadCount} activeFilter={activeFilter} onPress={setActiveFilter} />
                <FilterTab type="recent" label="Recent" badge={unreadCount} activeFilter={activeFilter} onPress={setActiveFilter} />
                <FilterTab type="friends" label="Friends" activeFilter={activeFilter} onPress={setActiveFilter} />
                <FilterTab type="all" label="All" activeFilter={activeFilter} onPress={setActiveFilter} />
              </View>

              {loading || actionLoading ? (
                <View style={styles.loadingWrap}>
                  <ActivityIndicator size="large" color={colors.accent} />
                </View>
              ) : (
                <FlatList
                  data={filteredItems}
                  keyExtractor={item => item.id}
                  showsVerticalScrollIndicator={false}
                  contentContainerStyle={styles.listContent}
                  renderItem={({item}) => {
                    if (item.kind === 'conversation') {
                      const {conversation} = item;
                      const other = conversation.otherParticipant;
                      const otherLabel = getParticipantLabel(other);
                      const isUnread = conversation.unreadCount > 0;
                      return (
                        <Pressable
                          style={styles.rowCard}
                          onLongPress={() => handleLongPress(item)}
                          onPress={() =>
                            onOpenConversation({conversationId: conversation.id})
                          }>
                          <View style={styles.avatarWrap}>
                            <View style={styles.avatar}>
                              <Text style={styles.avatarText}>
                                {otherLabel.charAt(0).toUpperCase()}
                              </Text>
                            </View>
                          </View>

                          <View style={styles.body}>
                            <View style={styles.topRow}>
                              <Text style={[styles.name, isUnread && styles.nameUnread]}>
                                {otherLabel}
                              </Text>
                              <Text style={[styles.time, isUnread && styles.timeUnread]}>
                                {formatMessageTime(conversation.lastMessage?.createdAt)}
                              </Text>
                            </View>
                            <View style={styles.previewRow}>
                              <Text style={[styles.preview, isUnread && styles.previewUnread]} numberOfLines={1}>
                                {conversation.lastMessage?.textPreview || 'No messages yet'}
                              </Text>
                              {isUnread ? (
                                <View style={styles.unreadBadge}>
                                  <Text style={styles.unreadText}>
                                    {conversation.unreadCount > 99 ? '99+' : conversation.unreadCount}
                                  </Text>
                                </View>
                              ) : null}
                            </View>
                          </View>
                        </Pressable>
                      );
                    }

                    if (item.kind === 'user') {
                      const {user} = item;
                      const userLabel = getParticipantLabel(user);
                      return (
                        <Pressable
                          style={styles.rowCard}
                          onLongPress={() => handleLongPress(item)}
                          onPress={() =>
                            onOpenConversation({
                              participantUserId: user.id,
                              conversationId: user.existingConversationId || undefined,
                            })
                          }>
                          <View style={styles.avatarWrap}>
                            <View style={styles.avatarSecondary}>
                              <Text style={styles.avatarText}>
                                {userLabel.charAt(0).toUpperCase()}
                              </Text>
                            </View>
                          </View>

                          <View style={styles.body}>
                            <Text style={styles.name}>
                              {userLabel}
                            </Text>
                            <Text style={styles.metaText}>
                              {user.email || 'No email available'}
                            </Text>
                          </View>
                        </Pressable>
                      );
                    }

                    return null;
                  }}
                  ListEmptyComponent={
                    <View style={styles.emptyState}>
                      <Text style={styles.emptyTitle}>
                        {searchQuery ? 'No matches found.' : 'Nothing here yet.'}
                      </Text>
                      <Text style={styles.emptySubtitle}>
                        {searchQuery
                          ? 'Try searching for something else.'
                          : activeFilter === 'unread'
                          ? 'You have no unread messages.'
                          : activeFilter === 'recent'
                          ? 'Start a conversation to see it here.'
                          : 'No users found.'}
                      </Text>
                    </View>
                  }
                />
              )}
            </View>
          </View>
        </View>
      </LinearGradient>

      {/* ── Long-press bottom sheet ── */}
      <Modal
        visible={optionsVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setOptionsVisible(false)}>
        <Pressable style={styles.modalOverlay} onPress={() => setOptionsVisible(false)}>
          <View style={[styles.sheetContainer, {paddingBottom: insets.bottom + 16}]}>
            <View style={styles.sheetHandle} />
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>{selectedItem?.name}</Text>
              <Text style={styles.sheetSubtitle}>Manage conversation</Text>
            </View>

            <View style={styles.optionsList}>
              <Pressable
                style={styles.optionButton}
                onPress={() => handleAction('pin')}>
                <View style={styles.optionRow}>
                  <PinIcon />
                  <Text style={styles.optionText}>Pin conversation</Text>
                </View>
              </Pressable>
              <Pressable
                style={styles.optionButton}
                onPress={() => handleAction('muteMessages')}>
                <View style={styles.optionRow}>
                  <MuteIcon />
                  <Text style={styles.optionText}>Mute messages</Text>
                </View>
              </Pressable>
              <Pressable
                style={styles.optionButton}
                onPress={() => handleAction('muteCalls')}>
                <View style={styles.optionRow}>
                  <PhoneMuteIcon />
                  <Text style={styles.optionText}>Mute calls</Text>
                </View>
              </Pressable>
              <View style={styles.optionDivider} />
              <Pressable
                style={styles.optionButton}
                onPress={() => handleAction('delete')}>
                <View style={styles.optionRow}>
                  <TrashIcon />
                  <Text style={[styles.optionText, styles.optionTextDanger]}>
                    Delete chat history
                  </Text>
                </View>
              </Pressable>
            </View>

            <Pressable
              style={styles.sheetCancel}
              onPress={() => setOptionsVisible(false)}>
              <Text style={styles.sheetCancelText}>Cancel</Text>
            </Pressable>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {flex: 1, backgroundColor: colors.background},
  background: {flex: 1},
  glowPrimary: {
    position: 'absolute', top: -120, right: -80,
    width: 260, height: 260, borderRadius: 130,
    backgroundColor: 'rgba(123, 97, 255, 0.18)',
  },
  glowSecondary: {
    position: 'absolute', bottom: -140, left: -90,
    width: 280, height: 280, borderRadius: 140,
    backgroundColor: 'rgba(78, 205, 196, 0.14)',
  },
  overlay: {flex: 1, backgroundColor: 'rgba(4, 8, 18, 0.62)'},
  safeArea: {flex: 1, paddingHorizontal: spacing.md, paddingBottom: spacing.md},
  card: {
    flex: 1, borderRadius: 34, paddingHorizontal: 20,
    paddingTop: 18, paddingBottom: spacing.md,
    backgroundColor: colors.card,
    borderWidth: 1, borderColor: colors.cardBorder,
  },
  header: {alignItems: 'center', marginBottom: spacing.md},
  titleCentered: {
    color: colors.textPrimary, fontSize: 24, fontWeight: '700', letterSpacing: 0.5,
  },
  searchContainer: {marginBottom: spacing.md},
  searchInner: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    height: 50, backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderRadius: 16, paddingHorizontal: spacing.md,
    borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  searchInput: {
    flex: 1, color: colors.textPrimary, fontSize: 15,
  },
  filterRow: {
    flexDirection: 'row', marginBottom: spacing.lg,
    paddingHorizontal: 4, gap: spacing.lg,
  },
  filterTab: {paddingVertical: 4, position: 'relative'},
  filterTabActive: {},
  filterTabInner: {flexDirection: 'row', alignItems: 'center', gap: 6},
  filterTabText: {color: 'rgba(255, 255, 255, 0.5)', fontSize: 15, fontWeight: '600'},
  filterTabTextActive: {color: colors.textPrimary},
  filterBadge: {
    minWidth: 18, height: 18, borderRadius: 9,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: colors.accent, paddingHorizontal: 4,
  },
  filterBadgeText: {color: '#000', fontSize: 10, fontWeight: '800'},
  filterUnderline: {
    position: 'absolute', bottom: -8, left: 0, right: 0,
    height: 3, backgroundColor: colors.accent, borderRadius: 2,
  },
  loadingWrap: {flex: 1, alignItems: 'center', justifyContent: 'center'},
  listContent: {paddingBottom: spacing.xl, gap: spacing.md},
  rowCard: {
    flexDirection: 'row', alignItems: 'center',
    padding: spacing.md, borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.06)',
    gap: spacing.md,
  },
  avatarWrap: {},
  avatar: {
    width: 52, height: 52, borderRadius: 26,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(111, 169, 255, 0.15)',
  },
  avatarSecondary: {
    width: 52, height: 52, borderRadius: 26,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(45, 212, 255, 0.15)',
  },
  avatarText: {color: colors.textPrimary, fontSize: 20, fontWeight: '700'},
  body: {flex: 1, gap: 3},
  topRow: {flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm},
  name: {flex: 1, color: colors.textPrimary, fontSize: 16, fontWeight: '600'},
  nameUnread: {fontWeight: '700'},
  time: {color: colors.textMuted, fontSize: 11},
  timeUnread: {color: colors.accent, fontWeight: '600'},
  previewRow: {flexDirection: 'row', alignItems: 'center', gap: 6},
  preview: {flex: 1, color: colors.textSecondary, fontSize: 13, lineHeight: 18},
  previewUnread: {color: colors.textPrimary, fontWeight: '500'},
  metaText: {color: 'rgba(111, 169, 255, 0.8)', fontSize: 12, fontWeight: '500'},
  unreadBadge: {
    minWidth: 22, height: 22, borderRadius: 11,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: colors.accent, paddingHorizontal: 4,
  },
  unreadText: {color: '#000', fontSize: 11, fontWeight: '800'},
  emptyState: {
    alignItems: 'center', justifyContent: 'center',
    paddingVertical: spacing.xl, gap: spacing.sm,
  },
  emptyTitle: {color: colors.textPrimary, fontSize: 16, fontWeight: '700'},
  emptySubtitle: {color: colors.textMuted, fontSize: 13, lineHeight: 20, textAlign: 'center'},
  // ── Bottom sheet ──
  modalOverlay: {flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.6)', justifyContent: 'flex-end'},
  sheetContainer: {
    backgroundColor: '#1C1F2E', borderTopLeftRadius: 32, borderTopRightRadius: 32,
    paddingTop: 16, paddingHorizontal: spacing.lg,
  },
  sheetHandle: {
    width: 40, height: 4, backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 2, alignSelf: 'center', marginBottom: spacing.lg,
  },
  sheetHeader: {marginBottom: spacing.lg, alignItems: 'center'},
  sheetTitle: {color: colors.textPrimary, fontSize: 18, fontWeight: '700', marginBottom: 4},
  sheetSubtitle: {color: 'rgba(255, 255, 255, 0.4)', fontSize: 13},
  optionsList: {gap: 6},
  optionButton: {
    paddingVertical: spacing.md, paddingHorizontal: spacing.md,
    borderRadius: 16, backgroundColor: 'rgba(255, 255, 255, 0.04)',
  },
  optionRow: {flexDirection: 'row', alignItems: 'center', gap: 14},
  optionText: {color: colors.textPrimary, fontSize: 16, fontWeight: '600'},
  optionTextDanger: {color: '#FF5C5C'},
  optionDivider: {height: 1, backgroundColor: 'rgba(255, 255, 255, 0.08)', marginVertical: 4},
  sheetCancel: {marginTop: spacing.lg, paddingVertical: spacing.md, alignItems: 'center'},
  sheetCancelText: {color: 'rgba(255, 255, 255, 0.4)', fontSize: 16, fontWeight: '600'},
});

export default ChatListScreen;
