import React from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import {
  type ChatConversationSummary,
  type ChatDirectoryUser,
} from '../../services/chatmessaging/chatApi';
import {colors, spacing} from '../../theme';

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

const createItems = (
  conversations: ChatConversationSummary[],
  users: ChatDirectoryUser[],
): ChatListItem[] => {
  const items: ChatListItem[] = [];

  if (conversations.length > 0) {
    items.push({
      kind: 'section',
      id: 'section-conversations',
      title: 'Recent Conversations',
      subtitle: 'Tap a chat to continue where you left off.',
    });

    conversations.forEach(conversation => {
      items.push({
        kind: 'conversation',
        id: `conversation-${conversation.id}`,
        conversation,
      });
    });
  }

  items.push({
    kind: 'section',
    id: 'section-people',
    title: 'People',
    subtitle: 'Start a realtime conversation with someone new.',
  });

  users.forEach(user => {
    items.push({
      kind: 'user',
      id: `user-${user.id}`,
      user,
    });
  });

  return items;
};

const ChatListScreen = ({
  conversations,
  users,
  loading,
  onBack,
  onRefresh,
  onOpenConversation,
}: ChatListScreenProps) => {
  const items = createItems(conversations, users);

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
              <View style={styles.headerRow}>
                <Pressable onPress={onBack} hitSlop={8} style={styles.backButton}>
                  <Text style={styles.backButtonText}>Back</Text>
                </Pressable>
                <Pressable onPress={onRefresh} hitSlop={8} style={styles.refreshButton}>
                  <Text style={styles.refreshButtonText}>Refresh</Text>
                </Pressable>
              </View>

              <View style={styles.headerCopy}>
                <Text style={styles.eyebrow}>Live Messaging</Text>
                <Text style={styles.title}>Chats</Text>
                <Text style={styles.subtitle}>
                  Pick an existing conversation or tap a user to open a realtime
                  thread.
                </Text>
              </View>

              {loading ? (
                <View style={styles.loadingWrap}>
                  <ActivityIndicator size="large" color={colors.accent} />
                </View>
              ) : (
                <FlatList
                  data={items}
                  keyExtractor={item => item.id}
                  showsVerticalScrollIndicator={false}
                  contentContainerStyle={styles.listContent}
                  renderItem={({item}) => {
                    if (item.kind === 'section') {
                      return (
                        <View style={styles.sectionHeader}>
                          <Text style={styles.sectionTitle}>{item.title}</Text>
                          <Text style={styles.sectionSubtitle}>{item.subtitle}</Text>
                        </View>
                      );
                    }

                    if (item.kind === 'conversation') {
                      const {conversation} = item;
                      const other = conversation.otherParticipant;
                      return (
                        <Pressable
                          style={styles.rowCard}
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
                            <Text style={styles.metaText}>{other.email}</Text>
                            <Text style={styles.preview} numberOfLines={2}>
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

                    const {user} = item;
                    return (
                      <Pressable
                        style={styles.rowCard}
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
                          <Text style={styles.preview}>
                            {user.existingConversationId
                              ? 'Continue your existing chat.'
                              : 'Tap to create a new conversation.'}
                          </Text>
                        </View>
                      </Pressable>
                    );
                  }}
                  ListEmptyComponent={
                    <View style={styles.emptyState}>
                      <Text style={styles.emptyTitle}>No users available yet.</Text>
                      <Text style={styles.emptySubtitle}>
                        Sync at least two accounts in the app to start chatting.
                      </Text>
                    </View>
                  }
                />
              )}
            </View>
          </SafeAreaView>
        </View>
      </LinearGradient>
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
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 18},
    shadowOpacity: 0.28,
    shadowRadius: 28,
    elevation: 12,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  backButton: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  backButtonText: {
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: '600',
  },
  refreshButton: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderRadius: 14,
    backgroundColor: 'rgba(111, 169, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(111, 169, 255, 0.3)',
  },
  refreshButtonText: {
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  headerCopy: {
    marginBottom: spacing.md,
    gap: 4,
  },
  eyebrow: {
    color: colors.accentStrong,
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  title: {
    color: colors.textPrimary,
    fontSize: 32,
    fontWeight: '700',
  },
  subtitle: {
    color: colors.textSecondary,
    fontSize: 15,
    lineHeight: 22,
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
  sectionHeader: {
    marginTop: spacing.sm,
    gap: 4,
  },
  sectionTitle: {
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
  },
  sectionSubtitle: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 20,
  },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    gap: spacing.md,
  },
  avatar: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(111, 169, 255, 0.2)',
  },
  avatarSecondary: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(45, 212, 255, 0.18)',
  },
  avatarText: {
    color: colors.textPrimary,
    fontSize: 22,
    fontWeight: '700',
  },
  body: {
    flex: 1,
    gap: 4,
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
    fontSize: 12,
  },
  startText: {
    color: colors.accentStrong,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  metaText: {
    color: colors.accent,
    fontSize: 13,
    fontWeight: '600',
  },
  preview: {
    color: colors.textSecondary,
    fontSize: 14,
    lineHeight: 20,
  },
  unreadBadge: {
    minWidth: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xs,
    backgroundColor: 'rgba(45, 212, 255, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(45, 212, 255, 0.36)',
  },
  unreadText: {
    color: colors.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xl,
    gap: spacing.sm,
  },
  emptyTitle: {
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
  },
  emptySubtitle: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
  },
});

export default ChatListScreen;
