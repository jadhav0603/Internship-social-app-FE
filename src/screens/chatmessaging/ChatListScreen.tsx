import React, {useMemo, useState} from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import {
  type ChatConversationSummary,
  type ChatDirectoryUser,
} from '../../services/chatmessaging/chatApi';
import {colors, spacing} from '../../theme';

type FilterType = 'unread' | 'recent' | 'friends' | 'all';

type ChatListItem =
  | {kind: 'section'; id: string; title: string; subtitle: string}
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
};

const formatMessageTime = (value?: string | null) => {
  if (!value) {
    return '';
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '';
  }

  return date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
};

const ChatListScreen = ({
  conversations,
  users,
  loading,
  onOpenConversation,
}: ChatListScreenProps) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<FilterType>('recent');
  const [optionsVisible, setOptionsVisible] = useState(false);
  const [selectedItem, setSelectedItem] = useState<{
    id: string;
    name: string;
    type: 'conversation' | 'user';
  } | null>(null);

  const filteredItems = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    const items: ChatListItem[] = [];

    // Filter Conversations
    const filteredConversations = conversations.filter(conv => {
      const name = (conv.otherParticipant.displayName || conv.otherParticipant.email).toLowerCase();
      const matchesSearch = !query || name.includes(query);
      
      if (activeFilter === 'unread') {
        return matchesSearch && conv.unreadCount > 0;
      }
      if (activeFilter === 'recent') {
        return matchesSearch;
      }
      return false;
    });

    // Filter Users
    const filteredUsers = users.filter(user => {
      const name = (user.displayName || user.email).toLowerCase();
      const matchesSearch = !query || name.includes(query);

      if (activeFilter === 'friends' || activeFilter === 'all') {
        return matchesSearch;
      }
      return false;
    });

    if (filteredConversations.length > 0) {
      filteredConversations.forEach(conversation => {
        items.push({
          kind: 'conversation',
          id: `conversation-${conversation.id}`,
          conversation,
        });
      });
    }

    if (filteredUsers.length > 0) {
      filteredUsers.forEach(user => {
        items.push({
          kind: 'user',
          id: `user-${user.id}`,
          user,
        });
      });
    }

    return items;
  }, [conversations, users, searchQuery, activeFilter]);

  const handleLongPress = (item: ChatListItem) => {
    if (item.kind === 'conversation') {
      const {conversation} = item;
      setSelectedItem({
        id: conversation.id,
        name: conversation.otherParticipant.displayName || conversation.otherParticipant.email,
        type: 'conversation',
      });
    } else if (item.kind === 'user') {
      const {user} = item;
      setSelectedItem({
        id: user.id,
        name: user.displayName || user.email,
        type: 'user',
      });
    }
    setOptionsVisible(true);
  };

  const FilterTab = ({type, label}: {type: FilterType; label: string}) => (
    <Pressable
      style={[styles.filterTab, activeFilter === type && styles.filterTabActive]}
      onPress={() => setActiveFilter(type)}>
      <Text style={[styles.filterTabText, activeFilter === type && styles.filterTabTextActive]}>
        {label}
      </Text>
      {activeFilter === type && <View style={styles.filterUnderline} />}
    </Pressable>
  );

  const OptionButton = ({label, type}: {label: string; type?: 'danger'}) => (
    <Pressable
      style={styles.optionButton}
      onPress={() => setOptionsVisible(false)}>
      <Text style={[styles.optionText, type === 'danger' && styles.optionTextDanger]}>
        {label}
      </Text>
    </Pressable>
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
          <SafeAreaView style={styles.safeArea}>
            <View style={styles.card}>
              <View style={styles.header}>
                <Text style={styles.titleCentered}>Chats</Text>
              </View>

              <View style={styles.searchContainer}>
                <TextInput
                  style={styles.searchInput}
                  placeholder="Search messages or people..."
                  placeholderTextColor="rgba(255, 255, 255, 0.4)"
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                />
              </View>

              <View style={styles.filterRow}>
                <FilterTab type="unread" label="Unread" />
                <FilterTab type="recent" label="Recent" />
                <FilterTab type="friends" label="Friends" />
                <FilterTab type="all" label="All" />
              </View>

              {loading ? (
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
                      return (
                        <Pressable
                          style={styles.rowCard}
                          onLongPress={() => handleLongPress(item)}
                          onPress={() =>
                            onOpenConversation({
                              conversationId: conversation.id,
                            })
                          }>
                          <View style={styles.avatar}>
                            <Text style={styles.avatarText}>
                              {(other.displayName || other.email || 'U')
                                .charAt(0)
                                .toUpperCase()}
                            </Text>
                          </View>

                          <View style={styles.body}>
                            <View style={styles.topRow}>
                              <Text style={styles.name}>
                                {other.displayName || other.email}
                              </Text>
                              <Text style={styles.time}>
                                {formatMessageTime(
                                  conversation.lastMessage?.createdAt,
                                )}
                              </Text>
                            </View>
                            <Text style={styles.preview} numberOfLines={1}>
                              {conversation.lastMessage?.textPreview ||
                                'Start chatting'}
                            </Text>
                          </View>

                          {conversation.unreadCount > 0 ? (
                            <View style={styles.unreadBadge}>
                              <Text style={styles.unreadText}>
                                {conversation.unreadCount}
                              </Text>
                            </View>
                          ) : null}
                        </Pressable>
                      );
                    }

                    if (item.kind === 'user') {
                      const {user} = item;
                      return (
                        <Pressable
                          style={styles.rowCard}
                          onLongPress={() => handleLongPress(item)}
                          onPress={() =>
                            onOpenConversation({
                              participantUserId: user.id,
                              conversationId:
                                user.existingConversationId || undefined,
                            })
                          }>
                          <View style={styles.avatarSecondary}>
                            <Text style={styles.avatarText}>
                              {(user.displayName || user.email || 'U')
                                .charAt(0)
                                .toUpperCase()}
                            </Text>
                          </View>

                          <View style={styles.body}>
                            <View style={styles.topRow}>
                              <Text style={styles.name}>
                                {user.displayName || 'Unnamed User'}
                              </Text>
                              <Text style={styles.startText}>
                                {user.existingConversationId ? 'Open' : 'Start'}
                              </Text>
                            </View>
                            <Text style={styles.metaText}>{user.email}</Text>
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
                            : 'Sync accounts to start chatting.'}
                      </Text>
                    </View>
                  }
                />
              )}
            </View>
          </SafeAreaView>
        </View>
      </LinearGradient>

      <Modal
        visible={optionsVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setOptionsVisible(false)}>
        <Pressable 
          style={styles.modalOverlay} 
          onPress={() => setOptionsVisible(false)}>
          <View style={styles.sheetContainer}>
            <View style={styles.sheetHandle} />
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>{selectedItem?.name}</Text>
              <Text style={styles.sheetSubtitle}>Manage user options</Text>
            </View>
            
            <View style={styles.optionsList}>
              <OptionButton label="Pin user" />
              <OptionButton label="Mute message" />
              <OptionButton label="Mute calls" />
              <View style={styles.optionDivider} />
              <OptionButton label="Delete" type="danger" />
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
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  background: {
    flex: 1,
  },
  glowPrimary: {
    position: 'absolute',
    top: -120,
    right: -80,
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: 'rgba(123, 97, 255, 0.18)',
  },
  glowSecondary: {
    position: 'absolute',
    bottom: -140,
    left: -90,
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: 'rgba(78, 205, 196, 0.14)',
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(4, 8, 18, 0.62)',
  },
  safeArea: {
    flex: 1,
    padding: spacing.md,
  },
  card: {
    flex: 1,
    borderRadius: 34,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: spacing.md,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  header: {
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  titleCentered: {
    color: colors.textPrimary,
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  searchContainer: {
    marginBottom: spacing.md,
  },
  searchInput: {
    height: 50,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderRadius: 16,
    paddingHorizontal: spacing.md,
    color: colors.textPrimary,
    fontSize: 15,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  filterRow: {
    flexDirection: 'row',
    marginBottom: spacing.lg,
    paddingHorizontal: 4,
    gap: spacing.lg,
  },
  filterTab: {
    paddingVertical: 4,
    position: 'relative',
  },
  filterTabActive: {
  },
  filterTabText: {
    color: 'rgba(255, 255, 255, 0.5)',
    fontSize: 15,
    fontWeight: '600',
  },
  filterTabTextActive: {
    color: colors.textPrimary,
  },
  filterUnderline: {
    position: 'absolute',
    bottom: -8,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: colors.accent,
    borderRadius: 2,
  },
  loadingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContent: {
    paddingBottom: spacing.xl,
    gap: spacing.md,
  },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
    gap: spacing.md,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(111, 169, 255, 0.15)',
  },
  avatarSecondary: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(45, 212, 255, 0.15)',
  },
  avatarText: {
    color: colors.textPrimary,
    fontSize: 20,
    fontWeight: '700',
  },
  body: {
    flex: 1,
    gap: 2,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  name: {
    flex: 1,
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  time: {
    color: colors.textMuted,
    fontSize: 11,
  },
  startText: {
    color: colors.accentStrong,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  metaText: {
    color: 'rgba(111, 169, 255, 0.8)',
    fontSize: 12,
    fontWeight: '500',
  },
  preview: {
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 18,
  },
  unreadBadge: {
    minWidth: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accent,
    paddingHorizontal: 4,
  },
  unreadText: {
    color: '#000',
    fontSize: 11,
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
    padding: spacing.lg,
    paddingBottom: spacing.xl,
    minHeight: '40%',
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
    marginBottom: spacing.xl,
    alignItems: 'center',
  },
  sheetTitle: {
    color: colors.textPrimary,
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 4,
  },
  sheetSubtitle: {
    color: 'rgba(255, 255, 255, 0.4)',
    fontSize: 14,
  },
  optionsList: {
    gap: 8,
  },
  optionButton: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
  },
  optionText: {
    color: colors.textPrimary,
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

