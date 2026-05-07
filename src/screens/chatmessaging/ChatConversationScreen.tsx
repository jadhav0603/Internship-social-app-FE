import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  Alert,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import {
  type ChatAttachment,
  type ChatConversationSummary,
  type ChatMessage,
} from '../../services/chatmessaging/chatApi';
import {colors, spacing} from '../../theme';

const EMOJIS = ['😀', '😂', '🔥', '❤️', '👏', '🎉', '😎', '🙏'];

const buildDraftAttachment = (
  kind: 'photo' | 'video' | 'file',
): ChatAttachment => {
  if (kind === 'photo') {
    return {
      url: '',
      mimeType: 'image/mock',
      fileName: `snapshot-${Date.now()}.jpg`,
      size: 240000,
    };
  }

  if (kind === 'video') {
    return {
      url: '',
      mimeType: 'video/mock',
      fileName: `clip-${Date.now()}.mp4`,
      size: 2800000,
    };
  }

  return {
    url: '',
    mimeType: 'application/mock',
    fileName: `notes-${Date.now()}.pdf`,
    size: 86000,
  };
};

type ChatConversationScreenProps = {
  conversation: ChatConversationSummary;
  messages: ChatMessage[];
  currentUserId: string;
  loading: boolean;
  sending: boolean;
  typingUserName?: string | null;
  onBack: () => void;
  onTypingChange: (isTyping: boolean) => void;
  onSendMessage: (payload: {
    text: string;
    attachments: ChatAttachment[];
  }) => Promise<void>;
};

const formatTime = (value?: string | null) => {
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

const formatSize = (size: number) => {
  if (size >= 1000000) {
    return `${(size / 1000000).toFixed(1)} MB`;
  }

  if (size >= 1000) {
    return `${Math.round(size / 1000)} KB`;
  }

  return `${size} B`;
};

const ChatConversationScreen = ({
  conversation,
  currentUserId,
  loading,
  messages,
  onBack,
  onSendMessage,
  onTypingChange,
  sending,
  typingUserName,
}: ChatConversationScreenProps) => {
  const [draftText, setDraftText] = useState('');
  const [draftAttachments, setDraftAttachments] = useState<ChatAttachment[]>([]);
  const [showEmojiTray, setShowEmojiTray] = useState(false);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scrollViewRef = useRef<ScrollView | null>(null);

  const otherParticipant = conversation.otherParticipant;

  useEffect(() => {
    setDraftText('');
    setDraftAttachments([]);
    setShowEmojiTray(false);
    onTypingChange(false);
  }, [conversation.id, onTypingChange]);

  useEffect(() => {
    if (scrollViewRef.current) {
      scrollViewRef.current.scrollToEnd({animated: true});
    }
  }, [messages]);

  useEffect(
    () => () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      onTypingChange(false);
    },
    [onTypingChange],
  );

  const headerStatus = useMemo(() => {
    if (typingUserName) {
      return `${typingUserName} is typing...`;
    }

    return otherParticipant.email || 'Realtime conversation';
  }, [otherParticipant.email, typingUserName]);

  const handleDraftChange = (value: string) => {
    setDraftText(value);
    onTypingChange(true);

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      onTypingChange(false);
    }, 1200);
  };

  const handleQuickAttach = (kind: 'photo' | 'video' | 'file') => {
    setDraftAttachments(current => [...current, buildDraftAttachment(kind)]);
  };

  const handleRemoveAttachment = (fileName: string) => {
    setDraftAttachments(current =>
      current.filter(item => item.fileName !== fileName),
    );
  };

  const handleSend = async () => {
    const nextText = draftText.trim();

    if (!nextText && draftAttachments.length === 0) {
      return;
    }

    await onSendMessage({
      text: nextText,
      attachments: draftAttachments,
    });

    setDraftText('');
    setDraftAttachments([]);
    setShowEmojiTray(false);
    onTypingChange(false);
  };

  const showComingSoon = (label: string) => {
    Alert.alert(
      label,
      `${label} UI is ready. Hook in device media/calling services next.`,
    );
  };

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

      <LinearGradient
        colors={['#080A12', '#101828', '#0D0D0F']}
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

                <View style={styles.headerActions}>
                  <Pressable
                    style={styles.headerActionButton}
                    onPress={() => showComingSoon('Voice call')}>
                    <Text style={styles.headerActionText}>📞</Text>
                  </Pressable>
                  <Pressable
                    style={styles.headerActionButton}
                    onPress={() => showComingSoon('Video call')}>
                    <Text style={styles.headerActionText}>🎥</Text>
                  </Pressable>
                </View>
              </View>

              <View style={styles.headerProfile}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>
                    {(otherParticipant.displayName || otherParticipant.email || 'U')
                      .charAt(0)
                      .toUpperCase()}
                  </Text>
                </View>
                <View style={styles.headerText}>
                  <Text style={styles.chatName}>
                    {otherParticipant.displayName || otherParticipant.email}
                  </Text>
                  <Text style={styles.chatStatus}>{headerStatus}</Text>
                </View>
              </View>

              <ScrollView
                ref={scrollViewRef}
                style={styles.messagesWrap}
                contentContainerStyle={styles.messagesContent}
                showsVerticalScrollIndicator={false}>
                {messages.map(message => {
                  const isMine = message.senderId === currentUserId;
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
                        {message.text ? (
                          <Text style={styles.messageText}>{message.text}</Text>
                        ) : null}

                        {message.attachments.length > 0 ? (
                          <View style={styles.attachmentList}>
                            {message.attachments.map(attachment => (
                              <View
                                key={`${message.id}-${attachment.fileName}`}
                                style={styles.attachmentCard}>
                                <Text style={styles.attachmentName}>
                                  {attachment.fileName}
                                </Text>
                                <Text style={styles.attachmentMeta}>
                                  {attachment.mimeType} • {formatSize(attachment.size)}
                                </Text>
                              </View>
                            ))}
                          </View>
                        ) : null}

                        <Text style={styles.messageTime}>
                          {formatTime(message.createdAt)}
                        </Text>
                      </View>
                    </View>
                  );
                })}

                {typingUserName ? (
                  <View style={styles.typingBubble}>
                    <Text style={styles.typingText}>{typingUserName} is typing...</Text>
                  </View>
                ) : null}

                {loading ? (
                  <View style={styles.loadingState}>
                    <Text style={styles.loadingText}>Loading conversation...</Text>
                  </View>
                ) : null}
              </ScrollView>

              {draftAttachments.length > 0 ? (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.draftAttachmentRow}>
                  {draftAttachments.map(attachment => (
                    <View key={attachment.fileName} style={styles.draftAttachmentCard}>
                      <View style={styles.draftAttachmentCopy}>
                        <Text style={styles.draftAttachmentName}>
                          {attachment.fileName}
                        </Text>
                        <Text style={styles.draftAttachmentMeta}>
                          {attachment.mimeType} • {formatSize(attachment.size)}
                        </Text>
                      </View>
                      <Pressable onPress={() => handleRemoveAttachment(attachment.fileName)}>
                        <Text style={styles.removeAttachmentText}>×</Text>
                      </Pressable>
                    </View>
                  ))}
                </ScrollView>
              ) : null}

              {showEmojiTray ? (
                <View style={styles.emojiTray}>
                  {EMOJIS.map(emoji => (
                    <Pressable
                      key={emoji}
                      style={styles.emojiButton}
                      onPress={() => setDraftText(current => `${current}${emoji}`)}>
                      <Text style={styles.emojiText}>{emoji}</Text>
                    </Pressable>
                  ))}
                </View>
              ) : null}

              <View style={styles.quickActionRow}>
                <Pressable
                  style={styles.quickActionButton}
                  onPress={() => setShowEmojiTray(current => !current)}>
                  <Text style={styles.quickActionText}>😊</Text>
                </Pressable>
                <Pressable
                  style={styles.quickActionButton}
                  onPress={() => handleQuickAttach('photo')}>
                  <Text style={styles.quickActionText}>🖼️</Text>
                </Pressable>
                <Pressable
                  style={styles.quickActionButton}
                  onPress={() => handleQuickAttach('video')}>
                  <Text style={styles.quickActionText}>🎬</Text>
                </Pressable>
                <Pressable
                  style={styles.quickActionButton}
                  onPress={() => handleQuickAttach('file')}>
                  <Text style={styles.quickActionText}>📎</Text>
                </Pressable>
                <Pressable
                  style={styles.quickActionButton}
                  onPress={() => showComingSoon('Voice message')}>
                  <Text style={styles.quickActionText}>🎤</Text>
                </Pressable>
              </View>

              <View style={styles.composer}>
                <TextInput
                  placeholder="Type your message..."
                  placeholderTextColor={colors.textMuted}
                  style={styles.input}
                  multiline
                  value={draftText}
                  onChangeText={handleDraftChange}
                />
                <Pressable
                  style={[styles.sendButton, sending ? styles.sendButtonDisabled : null]}
                  onPress={handleSend}
                  disabled={sending}>
                  <Text style={styles.sendButtonText}>{sending ? '...' : 'Send'}</Text>
                </Pressable>
              </View>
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
    top: -110,
    left: -70,
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: 'rgba(78, 205, 196, 0.15)',
  },
  glowSecondary: {
    position: 'absolute',
    right: -100,
    bottom: -130,
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: 'rgba(123, 97, 255, 0.18)',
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  backButton: {
    alignSelf: 'flex-start',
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
  headerActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  headerActionButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(111, 169, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(111, 169, 255, 0.28)',
  },
  headerActionText: {
    fontSize: 18,
  },
  headerProfile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.md,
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
    maxWidth: '84%',
    borderRadius: 22,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    gap: spacing.xs,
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
  attachmentList: {
    gap: spacing.xs,
  },
  attachmentCard: {
    borderRadius: 16,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
  },
  attachmentName: {
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  attachmentMeta: {
    color: colors.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  messageTime: {
    color: colors.textMuted,
    fontSize: 11,
    marginTop: spacing.xs,
  },
  typingBubble: {
    alignSelf: 'flex-start',
    borderRadius: 18,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  typingText: {
    color: colors.textMuted,
    fontSize: 12,
    fontStyle: 'italic',
  },
  loadingState: {
    paddingVertical: spacing.md,
  },
  loadingText: {
    color: colors.textMuted,
    fontSize: 13,
  },
  draftAttachmentRow: {
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },
  draftAttachmentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  draftAttachmentCopy: {
    gap: 2,
  },
  draftAttachmentName: {
    color: colors.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  draftAttachmentMeta: {
    color: colors.textMuted,
    fontSize: 11,
  },
  removeAttachmentText: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  emojiTray: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.sm,
    padding: spacing.sm,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  emojiButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  emojiText: {
    fontSize: 20,
  },
  quickActionRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  quickActionButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.07)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  quickActionText: {
    fontSize: 18,
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  input: {
    flex: 1,
    minHeight: 54,
    maxHeight: 120,
    borderRadius: 18,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    color: colors.textPrimary,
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
  sendButtonDisabled: {
    opacity: 0.65,
  },
  sendButtonText: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
});

export default ChatConversationScreen;
