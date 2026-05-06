import React from 'react';
import {
  ImageBackground,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {type ChatThread} from '../../data/chatmessaging/chatData';
import {colors, spacing} from '../../theme';

const BACKGROUND_IMAGE =
  'https://images.unsplash.com/photo-1515263487990-61b07816b324?q=80&w=1600&auto=format&fit=crop';

type ChatConversationScreenProps = {
  chat: ChatThread;
  onBack: () => void;
};

const ChatConversationScreen = ({chat, onBack}: ChatConversationScreenProps) => {
  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

      <ImageBackground
        source={{uri: BACKGROUND_IMAGE}}
        resizeMode="cover"
        blurRadius={5}
        style={styles.background}>
        <View style={styles.overlay}>
          <SafeAreaView style={styles.safeArea}>
            <View style={styles.card}>
              <View style={styles.headerRow}>
                <Pressable onPress={onBack} hitSlop={8} style={styles.backButton}>
                  <Text style={styles.backButtonText}>Back</Text>
                </Pressable>

                <View style={styles.headerProfile}>
                  <View style={styles.avatar}>
                    <Text style={styles.avatarText}>
                      {chat.userName.charAt(0).toUpperCase()}
                    </Text>
                  </View>
                  <View style={styles.headerText}>
                    <Text style={styles.chatName}>{chat.userName}</Text>
                    <Text style={styles.chatStatus}>
                      {chat.handle} • {chat.status}
                    </Text>
                  </View>
                </View>
              </View>

              <ScrollView
                style={styles.messagesWrap}
                contentContainerStyle={styles.messagesContent}
                showsVerticalScrollIndicator={false}>
                {chat.messages.map(message => {
                  const isMine = message.sender === 'me';

                  return (
                    <View
                      key={message.id}
                      style={[
                        styles.messageRow,
                        isMine ? styles.messageRowMine : styles.messageRowOther,
                      ]}>
                      <View
                        style={[
                          styles.messageBubble,
                          isMine ? styles.messageBubbleMine : styles.messageBubbleOther,
                        ]}>
                        <Text style={styles.messageText}>{message.text}</Text>
                        <Text style={styles.messageTime}>{message.sentAt}</Text>
                      </View>
                    </View>
                  );
                })}
              </ScrollView>

              <View style={styles.composer}>
                <TextInput
                  placeholder="Type your message..."
                  placeholderTextColor={colors.textMuted}
                  editable={false}
                  style={styles.input}
                />
                <Pressable style={styles.sendButton}>
                  <Text style={styles.sendButtonText}>Send</Text>
                </Pressable>
              </View>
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
    backgroundColor: 'rgba(4, 8, 18, 0.62)',
  },
  safeArea: {
    flex: 1,
    padding: spacing.md,
  },
  card: {
    flex: 1,
    borderRadius: 34,
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 18,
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
  headerProfile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(111, 169, 255, 0.18)',
  },
  avatarText: {
    color: colors.textPrimary,
    fontSize: 22,
    fontWeight: '700',
  },
  headerText: {
    flex: 1,
  },
  chatName: {
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 2,
  },
  chatStatus: {
    color: colors.accent,
    fontSize: 13,
    fontWeight: '600',
  },
  messagesWrap: {
    flex: 1,
  },
  messagesContent: {
    paddingVertical: spacing.sm,
    gap: spacing.sm,
  },
  messageRow: {
    flexDirection: 'row',
  },
  messageRowMine: {
    justifyContent: 'flex-end',
  },
  messageRowOther: {
    justifyContent: 'flex-start',
  },
  messageBubble: {
    maxWidth: '82%',
    borderRadius: 22,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1,
  },
  messageBubbleMine: {
    backgroundColor: 'rgba(111, 169, 255, 0.18)',
    borderColor: 'rgba(111, 169, 255, 0.35)',
  },
  messageBubbleOther: {
    backgroundColor: 'rgba(255, 255, 255, 0.07)',
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  messageText: {
    color: colors.textPrimary,
    fontSize: 14,
    lineHeight: 21,
  },
  messageTime: {
    color: colors.textMuted,
    fontSize: 11,
    marginTop: spacing.xs,
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  input: {
    flex: 1,
    height: 54,
    borderRadius: 18,
    paddingHorizontal: spacing.md,
    color: colors.textMuted,
    backgroundColor: colors.inputFill,
    borderWidth: 1,
    borderColor: colors.inputBorder,
  },
  sendButton: {
    height: 54,
    paddingHorizontal: spacing.md,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.buttonFill,
    borderWidth: 1,
    borderColor: colors.buttonBorder,
  },
  sendButtonText: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
});

export default ChatConversationScreen;
