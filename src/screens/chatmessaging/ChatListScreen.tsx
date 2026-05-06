import React from 'react';
import {
  FlatList,
  ImageBackground,
  Pressable,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {type ChatThread} from '../../data/chatmessaging/chatData';
import {colors, spacing} from '../../theme';

const BACKGROUND_IMAGE =
  'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?q=80&w=1600&auto=format&fit=crop';

type ChatListScreenProps = {
  chats: ChatThread[];
  onBack: () => void;
  onOpenChat: (chat: ChatThread) => void;
};

const ChatListScreen = ({chats, onBack, onOpenChat}: ChatListScreenProps) => {
  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

      <ImageBackground
        source={{uri: BACKGROUND_IMAGE}}
        resizeMode="cover"
        blurRadius={4}
        style={styles.background}>
        <View style={styles.overlay}>
          <SafeAreaView style={styles.safeArea}>
            <View style={styles.card}>
              <View style={styles.headerRow}>
                <Pressable onPress={onBack} hitSlop={8} style={styles.backButton}>
                  <Text style={styles.backButtonText}>Back</Text>
                </Pressable>
                <View style={styles.headerCopy}>
                  <Text style={styles.eyebrow}>Messages</Text>
                  <Text style={styles.title}>Chat</Text>
                  <Text style={styles.subtitle}>
                    Recent conversations and user chat history.
                  </Text>
                </View>
              </View>

              <FlatList
                data={chats}
                keyExtractor={item => item.id}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.listContent}
                renderItem={({item}) => {
                  const lastMessage = item.messages[item.messages.length - 1];

                  return (
                    <Pressable style={styles.chatRow} onPress={() => onOpenChat(item)}>
                      <View style={styles.avatar}>
                        <Text style={styles.avatarText}>
                          {item.userName.charAt(0).toUpperCase()}
                        </Text>
                      </View>

                      <View style={styles.chatBody}>
                        <View style={styles.chatTopRow}>
                          <Text style={styles.chatName}>{item.userName}</Text>
                          <Text style={styles.chatTime}>{lastMessage?.sentAt || ''}</Text>
                        </View>

                        <Text style={styles.chatHandle}>
                          {item.handle} • {item.status}
                        </Text>
                        <Text style={styles.chatPreview} numberOfLines={2}>
                          {lastMessage?.text || 'Start chatting'}
                        </Text>
                      </View>

                      {item.unreadCount > 0 ? (
                        <View style={styles.unreadBadge}>
                          <Text style={styles.unreadText}>{item.unreadCount}</Text>
                        </View>
                      ) : null}
                    </Pressable>
                  );
                }}
              />
            </View>
          </SafeAreaView>
        </View>
      </ImageBackground>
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
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(4, 8, 18, 0.6)',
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
    marginBottom: spacing.md,
  },
  backButton: {
    alignSelf: 'flex-start',
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderRadius: 14,
    marginBottom: spacing.md,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  backButtonText: {
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: '600',
  },
  headerCopy: {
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
  listContent: {
    paddingBottom: spacing.md,
    gap: spacing.md,
  },
  chatRow: {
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
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(111, 169, 255, 0.2)',
  },
  avatarText: {
    color: colors.textPrimary,
    fontSize: 22,
    fontWeight: '700',
  },
  chatBody: {
    flex: 1,
    gap: 2,
  },
  chatTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  chatName: {
    flex: 1,
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  chatTime: {
    color: colors.textMuted,
    fontSize: 12,
  },
  chatHandle: {
    color: colors.accent,
    fontSize: 13,
    fontWeight: '600',
  },
  chatPreview: {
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
});

export default ChatListScreen;
