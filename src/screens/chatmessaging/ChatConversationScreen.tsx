import React, {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import FastImage from '@d11/react-native-fast-image';
import {launchCamera, launchImageLibrary} from 'react-native-image-picker';
import Modal from 'react-native-modal';
import LinearGradient from 'react-native-linear-gradient';
import Animated, {FadeIn, FadeInDown, Layout} from 'react-native-reanimated';
import {SafeAreaView, useSafeAreaInsets} from 'react-native-safe-area-context';
import Svg, {Circle, Line, Path, Polyline, Rect} from 'react-native-svg';
import {
  type ChatAttachment,
  type ChatConversationSummary,
  type ChatMessage,
  uploadChatImages,
} from '../../services/chatmessaging/chatApi';
import {colors, spacing} from '../../theme';

type DraftMedia = {
  id: string;
  uri: string;
  fileName: string;
  type: string;
  width?: number;
  height?: number;
  size?: number;
  progress: number;
  status: 'ready' | 'uploading' | 'failed';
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
    type: 'text' | 'media' | 'image' | 'emoji';
  }) => Promise<void>;
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const EMOJI_GROUPS = [
  {
    title: 'Smileys',
    items: [
      '\u{1F600}',
      '\u{1F601}',
      '\u{1F602}',
      '\u{1F923}',
      '\u{1F60A}',
      '\u{1F60D}',
      '\u{1F618}',
      '\u{1F60E}',
      '\u{1F642}',
      '\u{1F917}',
      '\u{1F914}',
      '\u{1F62D}',
      '\u{1F621}',
      '\u{1F973}',
      '\u{1F929}',
      '\u{1FAE3}',
    ],
  },
  {
    title: 'Gestures',
    items: [
      '\u{1F44D}',
      '\u{1F44E}',
      '\u{1F44F}',
      '\u{1F64C}',
      '\u{1F91D}',
      '\u{1F64F}',
      '\u{1F44C}',
      '\u270C\uFE0F',
      '\u{1F91E}',
      '\u{1F4AA}',
      '\u{1F44B}',
      '\u{1F525}',
      '\u2764\uFE0F',
      '\u{1F499}',
      '\u{1F4AF}',
      '\u2728',
    ],
  },
  {
    title: 'Chat',
    items: [
      '\u{1F389}',
      '\u{1F382}',
      '\u{1F381}',
      '\u2615',
      '\u{1F355}',
      '\u{1F354}',
      '\u{1F97A}',
      '\u{1F634}',
      '\u{1F92F}',
      '\u{1F605}',
      '\u{1F607}',
      '\u{1F61C}',
      '\u{1F62C}',
      '\u{1F60C}',
      '\u{1FAF6}',
      '\u{1F4AC}',
    ],
  },
];

const EMOJI_ONLY_REGEX =
  /^[\p{Extended_Pictographic}\p{Emoji_Presentation}\u200d\uFE0F\s]+$/u;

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

const formatDayLabel = (value?: string | null) => {
  if (!value) {
    return 'Today';
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return 'Today';
  }

  const today = new Date();
  if (date.toDateString() === today.toDateString()) {
    return 'Today';
  }

  return date.toLocaleDateString([], {
    month: 'short',
    day: 'numeric',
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

const isEmojiOnlyMessage = (value: string) => {
  const trimmed = value.trim();
  return Boolean(trimmed) && EMOJI_ONLY_REGEX.test(trimmed);
};

const buildImageAttachment = (
  item: DraftMedia,
  uploaded?: ChatAttachment,
): ChatAttachment => ({
  kind: 'image',
  url: uploaded?.url || item.uri,
  thumbnailUrl: uploaded?.thumbnailUrl || uploaded?.url || item.uri,
  mimeType: uploaded?.mimeType || item.type || 'image/jpeg',
  fileName: uploaded?.fileName || item.fileName,
  size: uploaded?.size || item.size || 0,
  width: uploaded?.width ?? item.width ?? null,
  height: uploaded?.height ?? item.height ?? null,
  duration: uploaded?.duration ?? null,
  publicId: uploaded?.publicId,
  resourceType: uploaded?.resourceType || 'image',
});

// ── Professional SVG icons ─────────────────────────────────
const BackArrowIcon = () => (
  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
    <Path d="M19 12H5M12 5l-7 7 7 7" stroke="#fff" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const SendPlaneIcon = () => (
  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
    <Path d="M22 2L11 13" stroke="#fff" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M22 2L15 22l-4-9-9-4 20-7z" stroke="#fff" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const AttachIcon = () => (
  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
    <Path d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48"
      stroke="rgba(255,255,255,0.8)" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const EmojiIcon = () => (
  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="10" stroke="rgba(255,255,255,0.6)" strokeWidth={1.8} />
    <Path d="M8 14s1.5 2 4 2 4-2 4-2" stroke="rgba(255,255,255,0.6)" strokeWidth={1.8} strokeLinecap="round" />
    <Line x1="9" y1="9" x2="9.01" y2="9" stroke="rgba(255,255,255,0.6)" strokeWidth={2.5} strokeLinecap="round" />
    <Line x1="15" y1="9" x2="15.01" y2="9" stroke="rgba(255,255,255,0.6)" strokeWidth={2.5} strokeLinecap="round" />
  </Svg>
);

const CloseIcon = ({size = 14}: {size?: number}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M18 6L6 18M6 6l12 12" stroke="#fff" strokeWidth={2.2} strokeLinecap="round" />
  </Svg>
);

const CallIcon = () => (
  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
    <Path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 013.07 9.11a19.79 19.79 0 01-3.07-8.67A2 2 0 012 .5h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L6.09 8.28A16 16 0 0015.71 17.9l1.16-1.16a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z"
      stroke="rgba(255,255,255,0.9)" strokeWidth={1.8} strokeLinejoin="round" />
  </Svg>
);

const VideoIcon = () => (
  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
    <Polyline points="23 7 16 12 23 17 23 7" stroke="rgba(255,255,255,0.9)" strokeWidth={1.8} strokeLinejoin="round" />
    <Rect x="1" y="5" width="15" height="14" rx="2" ry="2" stroke="rgba(255,255,255,0.9)" strokeWidth={1.8} />
  </Svg>
);

const getMessageTicks = (message: ChatMessage) => {
  if (message.deliveryStatus === 'failed') return '!';
  if (message.deliveryStatus === 'sending') return '\u23F3';
  if (message.deliveryStatus === 'seen' || message.seenAt) return '\u2713\u2713';
  if (message.deliveryStatus === 'received') return '\u2713\u2713';
  return '\u2713';
};

const MessageBubble = memo(
  ({
    item,
    isMine,
    maxBubbleWidth,
    onPreviewImage,
  }: {
    item: ChatMessage;
    isMine: boolean;
    maxBubbleWidth: number;
    onPreviewImage: (attachment: ChatAttachment) => void;
  }) => {
    const imageAttachments = item.attachments.filter(
      attachment =>
        attachment.kind === 'image' || attachment.resourceType === 'image',
    );
    const emojiOnly =
      item.type === 'emoji' ||
      (!imageAttachments.length && isEmojiOnlyMessage(item.text));

    return (
      <Animated.View
        entering={FadeInDown.duration(220)}
        layout={Layout.springify()}
        style={[
          styles.messageBlock,
          isMine ? styles.messageBlockMine : styles.messageBlockOther,
        ]}>
        <View
          style={[
            styles.messageBubble,
            {maxWidth: maxBubbleWidth},
            isMine ? styles.messageBubbleMine : styles.messageBubbleOther,
            emojiOnly && styles.messageBubbleEmoji,
          ]}>
          {imageAttachments.length > 0 ? (
            <View style={styles.imageGrid}>
              {imageAttachments.map(attachment => {
                const aspectRatio =
                  attachment.width && attachment.height
                    ? attachment.width / attachment.height
                    : 1;
                const messageImageStyle = {
                  aspectRatio:
                    aspectRatio > 0.6 && aspectRatio < 1.8 ? aspectRatio : 1,
                };

                return (
                  <Pressable
                    key={`${item.id}-${attachment.url}`}
                    onPress={() => onPreviewImage(attachment)}
                    style={styles.imageWrap}>
                    <Image
                      source={{
                        uri: attachment.thumbnailUrl || attachment.url,
                      }}
                      style={[
                        styles.messageImage,
                        {
                          aspectRatio:
                            aspectRatio > 0.6 && aspectRatio < 1.8
                              ? aspectRatio
                              : 1,
                        },
                      ]}
                      resizeMode="cover"
                    />
                  </Pressable>
                );
              })}
            </View>
          ) : null}

          {item.text ? (
            <Text
              style={[
                styles.messageText,
                emojiOnly && styles.emojiMessageText,
              ]}>
              {item.text}
            </Text>
          ) : null}

          <View
            style={[
              styles.messageFooter,
              isMine ? styles.messageFooterMine : styles.messageFooterOther,
            ]}>
            <Text style={styles.messageTime}>{formatTime(item.createdAt)}</Text>
            {isMine ? (
              <Text
                style={[
                  styles.messageTicks,
                  item.deliveryStatus === 'seen' || item.seenAt
                    ? styles.messageTicksSeen
                    : null,
                  item.deliveryStatus === 'failed' ? styles.failedStatus : null,
                ]}>
                {getMessageTicks(item)}
              </Text>
            ) : null}
          </View>
        </View>
      </Animated.View>
    );
  },
);

const ComposerThumbnail = memo(
  ({
    item,
    onRemove,
  }: {
    item: DraftMedia;
    onRemove: (id: string) => void;
  }) => (
    <Animated.View
      entering={FadeIn.duration(160)}
      style={styles.draftAttachmentCard}>
      <Image
        source={{uri: item.uri}}
        style={styles.draftAttachmentImage}
        resizeMode="cover"
      />
      <View style={styles.draftAttachmentOverlay}>
        <Text style={styles.draftAttachmentName} numberOfLines={1}>
          {item.fileName}
        </Text>
        <Text style={styles.draftAttachmentMeta}>
          {item.size ? formatSize(item.size) : 'Image'}
        </Text>
        {item.status === 'uploading' ? (
          <View style={styles.uploadBarTrack}>
            <View
              style={[
                styles.uploadBarFill,
                {width: `${Math.max(8, Math.round(item.progress * 100))}%`},
              ]}
            />
          </View>
        ) : null}
      </View>
      <Pressable
        onPress={() => onRemove(item.id)}
        style={styles.removeAttachmentButton}
        hitSlop={8}>
        <CloseIcon size={12} />
      </Pressable>
    </Animated.View>
  ),
);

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
  const insets = useSafeAreaInsets();
  const {width} = useWindowDimensions();
  const [draftText, setDraftText] = useState('');
  const [draftMedia, setDraftMedia] = useState<DraftMedia[]>([]);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showAttachSheet, setShowAttachSheet] = useState(false);
  const [previewAttachment, setPreviewAttachment] =
    useState<ChatAttachment | null>(null);
  const [composerHeight, setComposerHeight] = useState(46);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const listRef = useRef<FlatList<ChatMessage> | null>(null);

  const otherParticipant = conversation.otherParticipant;
  const avatarLabel = (
    otherParticipant.displayName ||
    otherParticipant.email ||
    'U'
  )
    .charAt(0)
    .toUpperCase();
  const maxBubbleWidth = Math.min(width * 0.7, 280);

  useEffect(() => {
    setDraftText('');
    setDraftMedia([]);
    setShowEmojiPicker(false);
    setShowAttachSheet(false);
    onTypingChange(false);
  }, [conversation.id, onTypingChange]);

  useEffect(() => {
    const timer = setTimeout(() => {
      listRef.current?.scrollToEnd({animated: true});
    }, 40);

    return () => clearTimeout(timer);
  }, [messages.length]);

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

  const setUploadProgress = useCallback((progress: number) => {
    setDraftMedia(current =>
      current.map(item => ({
        ...item,
        status: 'uploading',
        progress,
      })),
    );
  }, []);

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

  const appendMediaAssets = useCallback((assets?: any[]) => {
    if (!assets?.length) {
      return;
    }

    setDraftMedia(current => [
      ...current,
      ...assets
        .filter(asset => asset?.uri)
        .map(asset => ({
          id: `${asset.uri}-${Date.now()}-${Math.random()}`,
          uri: asset.uri,
          fileName: asset.fileName || `image-${Date.now()}.jpg`,
          type: asset.type || 'image/jpeg',
          width: asset.width,
          height: asset.height,
          size: asset.fileSize,
          progress: 0,
          status: 'ready' as const,
        })),
    ]);
  }, []);

  const handleOpenGallery = useCallback(async () => {
    setShowAttachSheet(false);
    const result = await launchImageLibrary({
      mediaType: 'photo',
      selectionLimit: 6,
      quality: 0.9,
    });

    if (result.didCancel) {
      return;
    }

    if (result.errorCode) {
      Alert.alert(
        'Media unavailable',
        result.errorMessage || 'Unable to open gallery.',
      );
      return;
    }

    appendMediaAssets(result.assets);
  }, [appendMediaAssets]);

  const handleOpenCamera = useCallback(async () => {
    setShowAttachSheet(false);
    const result = await launchCamera({
      mediaType: 'photo',
      quality: 0.9,
      saveToPhotos: true,
    });

    if (result.didCancel) {
      return;
    }

    if (result.errorCode) {
      Alert.alert(
        'Camera unavailable',
        result.errorMessage || 'Unable to open camera.',
      );
      return;
    }

    appendMediaAssets(result.assets);
  }, [appendMediaAssets]);

  const handleRemoveAttachment = useCallback((id: string) => {
    setDraftMedia(current => current.filter(item => item.id !== id));
  }, []);

  const handleSend = useCallback(async () => {
    const nextText = draftText.trim();

    if (!nextText && draftMedia.length === 0) {
      return;
    }

    try {
      let uploadedAttachments: ChatAttachment[] = [];

      if (draftMedia.length > 0) {
        setUploadProgress(0.08);
        uploadedAttachments = await uploadChatImages(
          draftMedia.map(item => ({
            uri: item.uri,
            fileName: item.fileName,
            type: item.type,
          })),
          progress => setUploadProgress(progress),
        );
        setUploadProgress(1);
      }

      const type: 'text' | 'media' | 'image' | 'emoji' =
        uploadedAttachments.length > 0
          ? nextText
            ? 'media'
            : 'image'
          : isEmojiOnlyMessage(nextText)
          ? 'emoji'
          : 'text';

      await onSendMessage({
        text: nextText,
        attachments:
          uploadedAttachments.length > 0
            ? uploadedAttachments
            : draftMedia.map(item => buildImageAttachment(item)),
        type,
      });

      setDraftText('');
      setDraftMedia([]);
      setShowEmojiPicker(false);
      setComposerHeight(46);
      onTypingChange(false);
    } catch (error) {
      setDraftMedia(current =>
        current.map(item => ({
          ...item,
          status: 'failed',
        })),
      );
      Alert.alert(
        'Send failed',
        error instanceof Error ? error.message : 'Unable to send your message.',
      );
    }
  }, [
    draftMedia,
    draftText,
    onSendMessage,
    onTypingChange,
    setUploadProgress,
  ]);

  // Emoji: allow multiple selections — do NOT close picker
  const handleEmojiSelect = useCallback(
    (emoji: string) => {
      setDraftText(current => `${current}${emoji}`);
      onTypingChange(true);
      setComposerHeight(current => Math.min(120, Math.max(46, current)));
    },
    [onTypingChange],
  );

  const renderItem = useCallback(
    ({item}: {item: ChatMessage; index: number}) => {
      const isMine = item.senderId === currentUserId;

      return (
        <MessageBubble
          item={item}
          isMine={isMine}
          maxBubbleWidth={maxBubbleWidth}
          onPreviewImage={setPreviewAttachment}
        />
      );
    },
    [currentUserId, maxBubbleWidth],
  );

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
          {/* Use paddingTop from insets so content clears the notch */}
          <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
            <KeyboardAvoidingView
              style={styles.keyboardWrap}
              behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
              keyboardVerticalOffset={Platform.OS === 'ios' ? insets.top + 12 : 0}>
              <View style={styles.card}>
                <View style={styles.headerRow}>
                  <Pressable
                    onPress={onBack}
                    hitSlop={8}
                    style={styles.backButton}>
                    <BackArrowIcon />
                  </Pressable>

                  <View style={styles.headerProfile}>
                    <View style={styles.avatar}>
                      <Text style={styles.avatarText}>{avatarLabel}</Text>
                    </View>
                    <View style={styles.headerText}>
                      <Text style={styles.chatName} numberOfLines={1}>
                        {otherParticipant.displayName || otherParticipant.email}
                      </Text>
                      <Text style={styles.chatStatus} numberOfLines={1}>
                        {headerStatus}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.headerActions}>
                    <Pressable
                      style={styles.headerActionButton}
                      onPress={() =>
                        Alert.alert('Call', 'Call UI is ready for integration.')
                      }>
                      <CallIcon />
                    </Pressable>
                    <Pressable
                      style={styles.headerActionButton}
                      onPress={() =>
                        Alert.alert(
                          'Video',
                          'Video call UI is ready for integration.',
                        )
                      }>
                      <VideoIcon />
                    </Pressable>
                  </View>
                </View>

                <FlatList
                  ref={listRef}
                  data={messages}
                  keyExtractor={item => item.id}
                  renderItem={renderItem}
                  showsVerticalScrollIndicator={false}
                  contentContainerStyle={styles.messagesContent}
                  removeClippedSubviews
                  initialNumToRender={14}
                  maxToRenderPerBatch={12}
                  windowSize={10}
                  keyboardShouldPersistTaps="handled"
                  ListHeaderComponent={
                    <View style={styles.dayChipWrap}>
                      <View style={styles.dayChip}>
                        <Text style={styles.dayChipText}>
                          {formatDayLabel(
                            messages[0]?.createdAt || new Date().toISOString(),
                          )}
                        </Text>
                      </View>
                    </View>
                  }
                  ListFooterComponent={
                    <View style={styles.listFooter}>
                      {typingUserName ? (
                        <Animated.View
                          entering={FadeIn.duration(180)}
                          style={styles.typingBubble}>
                          <Text style={styles.typingText}>
                            {typingUserName} is typing...
                          </Text>
                        </Animated.View>
                      ) : null}
                      {loading ? (
                        <View style={styles.loadingState}>
                          <ActivityIndicator color={colors.accent} />
                        </View>
                      ) : null}
                    </View>
                  }
                />

                {draftMedia.length > 0 ? (
                  <View style={styles.attachmentTray}>
                    {draftMedia.map(item => (
                      <ComposerThumbnail
                        key={item.id}
                        item={item}
                        onRemove={handleRemoveAttachment}
                      />
                    ))}
                  </View>
                ) : null}

                {showEmojiPicker ? (
                  <Animated.View
                    entering={FadeInDown.duration(180)}
                    style={[
                      styles.inlineEmojiSheet,
                      {maxHeight: Math.min(320, Math.max(220, width * 0.64))},
                    ]}>
                    <View style={styles.emojiSheetHeader}>
                      <Text style={styles.sheetTitle}>Emoji</Text>
                      <Pressable
                        onPress={() => setShowEmojiPicker(false)}
                        hitSlop={8}>
                        <CloseIcon size={18} />
                      </Pressable>
                    </View>
                    <ScrollView
                      style={styles.emojiSelectorWrap}
                      contentContainerStyle={styles.emojiScrollContent}
                      keyboardShouldPersistTaps="handled"
                      showsVerticalScrollIndicator={false}>
                      {EMOJI_GROUPS.map(group => (
                        <View key={group.title} style={styles.emojiGroup}>
                          <Text style={styles.emojiGroupTitle}>{group.title}</Text>
                          <View style={styles.emojiGrid}>
                            {group.items.map(emoji => (
                              <Pressable
                                key={`${group.title}-${emoji}`}
                                style={styles.emojiCell}
                                onPress={() => handleEmojiSelect(emoji)}>
                                <Text style={styles.emojiCellText}>{emoji}</Text>
                              </Pressable>
                            ))}
                          </View>
                        </View>
                      ))}
                    </ScrollView>
                  </Animated.View>
                ) : null}

                <View
                  style={[
                    styles.composerShell,
                    {paddingBottom: Math.max(insets.bottom, spacing.xs)},
                  ]}>
                  <View style={styles.composer}>
                    <Pressable
                      style={styles.sideComposerButton}
                      onPress={() => setShowAttachSheet(true)}>
                      <AttachIcon />
                    </Pressable>

                    <View style={styles.inputWrap}>
                      <TextInput
                        placeholder="Message"
                        placeholderTextColor={colors.textMuted}
                        style={[
                          styles.input,
                          {height: Math.max(46, composerHeight)},
                        ]}
                        multiline
                        textAlignVertical="top"
                        scrollEnabled
                        blurOnSubmit={false}
                        value={draftText}
                        onChangeText={handleDraftChange}
                        onContentSizeChange={event => {
                          const nextHeight = Math.min(
                            120,
                            Math.max(
                              46,
                              event.nativeEvent.contentSize.height + 18,
                            ),
                          );
                          setComposerHeight(nextHeight);
                        }}
                      />
                      <Pressable
                        style={styles.inlineEmojiButton}
                        onPress={() => {
                          Keyboard.dismiss();
                          setShowEmojiPicker(current => !current);
                        }}>
                        <EmojiIcon />
                      </Pressable>
                    </View>

                    <AnimatedPressable
                      style={[
                        styles.sendButton,
                        sending ? styles.sendButtonDisabled : null,
                      ]}
                      onPress={handleSend}
                      disabled={
                        sending || (!draftText.trim() && draftMedia.length === 0)
                      }>
                      {sending ? (
                        <ActivityIndicator
                          color={colors.textPrimary}
                          size="small"
                        />
                      ) : (
                        <SendPlaneIcon />
                      )}
                    </AnimatedPressable>
                  </View>
                </View>
              </View>
            </KeyboardAvoidingView>
          </SafeAreaView>
        </View>
      </LinearGradient>

      <Modal
        isVisible={showAttachSheet}
        onBackdropPress={() => setShowAttachSheet(false)}
        onBackButtonPress={() => setShowAttachSheet(false)}
        style={styles.bottomModal}
        backdropOpacity={0.45}>
        <View
          style={[
            styles.sheetCard,
            {paddingBottom: Math.max(insets.bottom, spacing.md)},
          ]}>
          <View style={styles.sheetHandle} />
          <Text style={styles.sheetTitle}>Add to message</Text>
          <Pressable style={styles.sheetAction} onPress={handleOpenCamera}>
            <Text style={styles.sheetActionTitle}>Camera</Text>
            <Text style={styles.sheetActionSubtitle}>
              Capture a photo and send it instantly.
            </Text>
          </Pressable>
          <Pressable style={styles.sheetAction} onPress={handleOpenGallery}>
            <Text style={styles.sheetActionTitle}>Gallery</Text>
            <Text style={styles.sheetActionSubtitle}>
              Choose one or more images from your library.
            </Text>
          </Pressable>
        </View>
      </Modal>

      <Modal
        isVisible={Boolean(previewAttachment)}
        onBackdropPress={() => setPreviewAttachment(null)}
        onBackButtonPress={() => setPreviewAttachment(null)}
        style={styles.previewModal}
        backdropOpacity={0.96}>
        <View style={styles.previewCard}>
          <Pressable
            onPress={() => setPreviewAttachment(null)}
            style={styles.previewCloseButton}>
            <CloseIcon size={18} />
          </Pressable>
          {previewAttachment ? (
            <Image
              source={{
                uri: previewAttachment.url,
              }}
              style={styles.previewImage}
              resizeMode="contain"
            />
          ) : null}
        </View>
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
    paddingHorizontal: spacing.md,
  },
  keyboardWrap: {
    flex: 1,
  },
  card: {
    flex: 1,
    borderRadius: 34,
    paddingHorizontal: 16,
    paddingTop: 14,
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
    marginBottom: spacing.md,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.08)',
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  backButtonText: {
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
  },
  headerProfile: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginLeft: 12,
    marginRight: 8,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(111, 169, 255, 0.18)',
  },
  avatarText: {
    color: colors.textPrimary,
    fontSize: 17,
    fontWeight: '700',
  },
  headerText: {
    flex: 1,
  },
  chatName: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 2,
  },
  chatStatus: {
    color: colors.accent,
    fontSize: 11,
    fontWeight: '600',
  },
  headerActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  headerActionButton: {
    minWidth: 52,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
    backgroundColor: 'rgba(111, 169, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(111, 169, 255, 0.28)',
  },
  headerActionText: {
    fontSize: 12,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  messagesContent: {
    paddingTop: 2,
    paddingBottom: spacing.md,
  },
  dayChipWrap: {
    alignItems: 'center',
    paddingTop: 6,
    paddingBottom: 16,
  },
  dayChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  dayChipText: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  messageBlock: {
    marginBottom: 12,
  },
  messageBlockMine: {
    alignItems: 'flex-end',
  },
  messageBlockOther: {
    alignItems: 'flex-start',
  },
  messageBubble: {
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    gap: 6,
  },
  messageBubbleMine: {
    backgroundColor: 'rgba(111, 169, 255, 0.18)',
    borderColor: 'rgba(111, 169, 255, 0.35)',
    borderBottomRightRadius: 8,
  },
  messageBubbleOther: {
    backgroundColor: 'rgba(255, 255, 255, 0.07)',
    borderColor: 'rgba(255, 255, 255, 0.12)',
    borderBottomLeftRadius: 8,
  },
  messageBubbleEmoji: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  messageText: {
    color: colors.textPrimary,
    fontSize: 15,
    lineHeight: 22,
  },
  emojiMessageText: {
    fontSize: 30,
    lineHeight: 38,
  },
  imageGrid: {
    gap: spacing.xs,
  },
  imageWrap: {
    overflow: 'hidden',
    borderRadius: 16,
  },
  messageImage: {
    width: 168,
    maxWidth: '100%',
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  messageFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
    minHeight: 16,
  },
  messageFooterMine: {
    justifyContent: 'flex-end',
  },
  messageFooterOther: {
    justifyContent: 'flex-start',
  },
  messageTime: {
    color: colors.textMuted,
    fontSize: 11,
  },
  messageTicks: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
  },
  messageTicksSeen: {
    color: '#4FC3F7',
  },
  failedStatus: {
    color: '#FF8A8A',
  },
  listFooter: {
    paddingTop: spacing.xs,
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
    alignItems: 'center',
  },
  attachmentTray: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: 8,
    marginBottom: 10,
  },
  inlineEmojiSheet: {
    marginTop: 8,
    marginBottom: 8,
    borderRadius: 24,
    paddingTop: spacing.md,
    paddingHorizontal: spacing.md,
    backgroundColor: 'rgba(17, 24, 39, 0.96)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  draftAttachmentCard: {
    width: 96,
    height: 112,
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  draftAttachmentImage: {
    width: '100%',
    height: '100%',
  },
  draftAttachmentOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 8,
    paddingVertical: 8,
    backgroundColor: 'rgba(4, 8, 18, 0.72)',
  },
  draftAttachmentName: {
    color: colors.textPrimary,
    fontSize: 11,
    fontWeight: '700',
  },
  draftAttachmentMeta: {
    color: colors.textSecondary,
    fontSize: 10,
    marginTop: 2,
  },
  uploadBarTrack: {
    height: 4,
    borderRadius: 99,
    marginTop: 6,
    backgroundColor: 'rgba(255,255,255,0.12)',
    overflow: 'hidden',
  },
  uploadBarFill: {
    height: '100%',
    borderRadius: 99,
    backgroundColor: colors.accent,
  },
  removeAttachmentButton: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(4,8,18,0.72)',
  },
  removeAttachmentText: {
    color: colors.textPrimary,
    fontSize: 18,
    lineHeight: 20,
  },
  composerShell: {
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.08)',
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
  },
  sideComposerButton: {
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
    color: colors.textPrimary,
  },
  inputWrap: {
    flex: 1,
    position: 'relative',
    minHeight: 46,
  },
  input: {
    minHeight: 46,
    maxHeight: 120,
    borderRadius: 23,
    paddingHorizontal: 16,
    paddingTop: 11,
    paddingBottom: 11,
    paddingRight: 42,
    color: colors.textPrimary,
    backgroundColor: colors.inputFill,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    fontSize: 15,
    lineHeight: 20,
    textAlignVertical: 'top',
  },
  inlineEmojiButton: {
    position: 'absolute',
    right: 10,
    bottom: 9,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inlineEmojiText: {
    color: colors.textSecondary,
    fontSize: 18,
  },
  sendButton: {
    minWidth: 54,
    height: 46,
    paddingHorizontal: 14,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.buttonFill,
    borderWidth: 1,
    borderColor: colors.buttonBorder,
  },
  sendButtonDisabled: {
    opacity: 0.7,
  },
  sendButtonText: {
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
  },
  bottomModal: {
    justifyContent: 'flex-end',
    margin: 0,
  },
  sheetCard: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: spacing.md,
    paddingHorizontal: spacing.md,
    backgroundColor: 'rgba(17, 24, 39, 0.96)',
    borderTopWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 48,
    height: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.2)',
    marginBottom: spacing.md,
  },
  sheetTitle: {
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
  },
  emojiSheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  sheetTitle: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  sheetAction: {
    paddingVertical: spacing.md,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.08)',
  },
  sheetActionTitle: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  sheetActionSubtitle: {
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 4,
  },
  emojiSelectorWrap: {
    maxHeight: 300,
  },
  emojiScrollContent: {
    paddingBottom: spacing.md,
  },
  emojiGroup: {
    marginBottom: spacing.md,
  },
  emojiGroupTitle: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 10,
  },
  emojiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  emojiCell: {
    width: '16.5%',
    aspectRatio: 1,
    minWidth: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  emojiCellText: {
    fontSize: 24,
  },
  previewModal: {
    margin: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  previewCard: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    backgroundColor: 'rgba(4, 8, 18, 0.92)',
  },
  previewCloseButton: {
    position: 'absolute',
    top: 54,
    right: 20,
    zIndex: 2,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  previewCloseText: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  previewImage: {
    width: '100%',
    height: '82%',
  },
});

export default ChatConversationScreen;
