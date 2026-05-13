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
import {
  launchCamera,
  launchImageLibrary,
} from 'react-native-image-picker';
import {
  errorCodes,
  isErrorWithCode,
  pick,
  types,
} from '@react-native-documents/picker';
import Modal from 'react-native-modal';
import Animated, {FadeIn, FadeInDown, Layout} from 'react-native-reanimated';
import {SafeAreaView, useSafeAreaInsets} from 'react-native-safe-area-context';
import Svg, {Circle, Line, Path} from 'react-native-svg';
import {useTheme} from '../../context/ThemeContext';
import {
  type ChatAttachment,
  type ChatConversationSummary,
  type ChatMessage,
  type SharedContentPayload,
  uploadChatImages,
} from '../../services/chatmessaging/chatApi';
import {SharedContentBubble} from '../../components/chatmessaging/SharedContentBubble';
import {colors, spacing} from '../../theme';

type DraftMedia = {
  id: string;
  uri: string;
  fileName: string;
  type: string;
  kind: 'image' | 'video' | 'file';
  width?: number;
  height?: number;
  size?: number;
  duration?: number;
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
  onPressProfile?: () => void;
  onTypingChange: (isTyping: boolean) => void;
  onSendMessage: (payload: {
    text: string;
    attachments: ChatAttachment[];
    type: 'text' | 'media' | 'image' | 'emoji';
  }) => Promise<void>;
  onDeleteMessages: (payload: {
    messageIds: string[];
    scope: 'self' | 'everyone';
  }) => Promise<void>;
  onClearConversation: () => Promise<void>;
  onPressSharedContent?: (content: SharedContentPayload) => void;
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

const inferAttachmentKind = (mimeType = ''): 'image' | 'video' | 'file' => {
  if (mimeType.startsWith('video/')) {
    return 'video';
  }

  if (mimeType.startsWith('image/')) {
    return 'image';
  }

  return 'file';
};

const buildDraftAttachment = (
  item: DraftMedia,
  uploaded?: ChatAttachment,
): ChatAttachment => ({
  kind: uploaded?.kind || item.kind,
  url: uploaded?.url || item.uri,
  thumbnailUrl:
    uploaded?.thumbnailUrl ||
    uploaded?.url ||
    (item.kind === 'image' || item.kind === 'video' ? item.uri : ''),
  mimeType: uploaded?.mimeType || item.type || 'application/octet-stream',
  fileName: uploaded?.fileName || item.fileName,
  size: uploaded?.size || item.size || 0,
  width: uploaded?.width ?? item.width ?? null,
  height: uploaded?.height ?? item.height ?? null,
  duration: uploaded?.duration ?? item.duration ?? null,
  publicId: uploaded?.publicId,
  resourceType: uploaded?.resourceType || item.kind,
});

// ── Professional SVG icons ─────────────────────────────────
const BackArrowIcon = ({color = '#fff'}: {color?: string}) => (
  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
    <Path d="M19 12H5M12 5l-7 7 7 7" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const SendPlaneIcon = ({color = '#fff'}: {color?: string}) => (
  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
    <Path d="M22 2L11 13" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M22 2L15 22l-4-9-9-4 20-7z" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const AttachIcon = ({
  color = 'rgba(255,255,255,0.8)',
}: {
  color?: string;
}) => (
  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
    <Path d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48"
      stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const EmojiIcon = ({
  color = 'rgba(255,255,255,0.6)',
}: {
  color?: string;
}) => (
  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="10" stroke={color} strokeWidth={1.8} />
    <Path d="M8 14s1.5 2 4 2 4-2 4-2" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
    <Line x1="9" y1="9" x2="9.01" y2="9" stroke={color} strokeWidth={2.5} strokeLinecap="round" />
    <Line x1="15" y1="9" x2="15.01" y2="9" stroke={color} strokeWidth={2.5} strokeLinecap="round" />
  </Svg>
);

const CloseIcon = ({
  size = 14,
  color = '#fff',
}: {
  size?: number;
  color?: string;
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M18 6L6 18M6 6l12 12" stroke={color} strokeWidth={2.2} strokeLinecap="round" />
  </Svg>
);

const DotsVerticalIcon = ({
  color = 'rgba(255,255,255,0.92)',
}: {
  color?: string;
}) => (
  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="5" r="1.8" fill={color} />
    <Circle cx="12" cy="12" r="1.8" fill={color} />
    <Circle cx="12" cy="19" r="1.8" fill={color} />
  </Svg>
);

const PlayIcon = () => (
  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
    <Path
      d="M8 6.5v11l9-5.5-9-5.5z"
      fill="rgba(255,255,255,0.95)"
    />
  </Svg>
);

const FileIcon = ({
  color = 'rgba(255,255,255,0.92)',
}: {
  color?: string;
}) => (
  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
    <Path
      d="M8 3h6l5 5v13a1 1 0 01-1 1H8a2 2 0 01-2-2V5a2 2 0 012-2z"
      stroke={color}
      strokeWidth={1.8}
      strokeLinejoin="round"
    />
    <Path
      d="M14 3v5h5"
      stroke={color}
      strokeWidth={1.8}
      strokeLinejoin="round"
    />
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
    selected,
    selectionEnabled,
    onPressMessage,
    onLongPressMessage,
    onPressSharedContent,
  }: {
    item: ChatMessage;
    isMine: boolean;
    maxBubbleWidth: number;
    onPreviewImage: (attachment: ChatAttachment) => void;
    selected: boolean;
    selectionEnabled: boolean;
    onPressMessage: (message: ChatMessage) => void;
    onLongPressMessage: (message: ChatMessage) => void;
    onPressSharedContent?: (content: SharedContentPayload) => void;
  }) => {
    const {isDarkMode} = useTheme();
    const fileIconColor = isDarkMode
      ? 'rgba(255,255,255,0.92)'
      : 'rgba(11,13,18,0.82)';
    const imageAttachments = item.attachments.filter(
      attachment =>
        attachment.kind === 'image' || attachment.resourceType === 'image',
    );
    const videoAttachments = item.attachments.filter(
      attachment =>
        attachment.kind === 'video' || attachment.resourceType === 'video',
    );
    const fileAttachments = item.attachments.filter(
      attachment =>
        attachment.kind === 'file' ||
        (attachment.resourceType !== 'image' &&
          attachment.resourceType !== 'video' &&
          attachment.kind !== 'image' &&
          attachment.kind !== 'video'),
    );
    const isDeletedMessage = Boolean(item.deletedForEveryoneAt) || item.isActive === false;
    const emojiOnly =
      (!isDeletedMessage && item.type === 'emoji') ||
      (!imageAttachments.length && isEmojiOnlyMessage(item.text));

    return (
      <Animated.View
        entering={FadeInDown.duration(220)}
        layout={Layout.springify()}
        style={[
          styles.messageBlock,
          isMine ? styles.messageBlockMine : styles.messageBlockOther,
        ]}>
        <Pressable
          onLongPress={() => onLongPressMessage(item)}
          onPress={() => onPressMessage(item)}
          delayLongPress={220}
          style={[
            styles.messageBubble,
            {maxWidth: maxBubbleWidth},
            isMine
              ? styles.messageBubbleMine
              : [
                  styles.messageBubbleOther,
                  !isDarkMode ? styles.messageBubbleOtherLight : null,
                ],
            emojiOnly && styles.messageBubbleEmoji,
            selected && styles.messageBubbleSelected,
            selectionEnabled && styles.messageBubbleSelectable,
          ]}>
          {imageAttachments.length > 0 ? (
            <View style={styles.imageGrid}>
              {imageAttachments.map(attachment => {
                const aspectRatio =
                  attachment.width && attachment.height
                    ? attachment.width / attachment.height
                    : 1;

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

          {videoAttachments.length > 0 ? (
            <View style={styles.imageGrid}>
              {videoAttachments.map(attachment => (
                <Pressable
                  key={`${item.id}-${attachment.url}`}
                  onPress={() => onPreviewImage(attachment)}
                  style={styles.videoCard}>
                  {attachment.thumbnailUrl ? (
                    <Image
                      source={{uri: attachment.thumbnailUrl}}
                      style={styles.videoPreview}
                      resizeMode="cover"
                    />
                  ) : (
                    <View style={styles.videoFallback} />
                  )}
                  <View style={styles.videoOverlay}>
                    <PlayIcon />
                    <Text style={styles.videoMetaText}>
                      {attachment.duration
                        ? `${Math.round(attachment.duration)}s`
                        : 'Video'}
                    </Text>
                  </View>
                </Pressable>
              ))}
            </View>
          ) : null}

          {fileAttachments.length > 0 ? (
            <View style={styles.fileList}>
              {fileAttachments.map(attachment => (
                <View
                  key={`${item.id}-${attachment.url}`}
                  style={[styles.fileCard, !isDarkMode ? styles.fileCardLight : null]}>
                  <FileIcon color={fileIconColor} />
                  <View style={styles.fileMeta}>
                    <Text
                      style={[styles.fileName, !isDarkMode ? styles.fileNameLight : null]}
                      numberOfLines={1}>
                      {attachment.fileName || 'Attachment'}
                    </Text>
                    <Text style={[styles.fileInfo, !isDarkMode ? styles.fileInfoLight : null]}>
                      {attachment.mimeType || 'File'}
                      {attachment.size ? ` • ${formatSize(attachment.size)}` : ''}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          ) : null}

          {item.type === 'shared_content' && item.sharedContent ? (
            <SharedContentBubble
              sharedContent={item.sharedContent}
              onPress={() => onPressSharedContent?.(item.sharedContent!)}
            />
          ) : null}


          {isDeletedMessage ? (
            <Text
              style={[
                styles.deletedMessageText,
                !isDarkMode ? styles.deletedMessageTextLight : null,
              ]}>
              Message deleted
            </Text>
          ) : item.text ? (
            <Text
              style={[
                styles.messageText,
                !isDarkMode ? styles.messageTextLight : null,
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
            <Text style={[styles.messageTime, !isDarkMode ? styles.messageTimeLight : null]}>
              {formatTime(item.createdAt)}
            </Text>
            {isMine ? (
              <Text
                style={[
                  styles.messageTicks,
                  !isDarkMode ? styles.messageTicksLight : null,
                  item.deliveryStatus === 'seen' || item.seenAt
                    ? styles.messageTicksSeen
                    : null,
                  item.deliveryStatus === 'failed' ? styles.failedStatus : null,
                ]}>
                {getMessageTicks(item)}
              </Text>
            ) : null}
          </View>
        </Pressable>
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
      {item.kind === 'image' ? (
        <Image
          source={{uri: item.uri}}
          style={styles.draftAttachmentImage}
          resizeMode="cover"
        />
      ) : item.kind === 'video' ? (
        <View style={styles.draftAttachmentVideoWrap}>
          <View style={styles.draftAttachmentVideoOverlay}>
            <PlayIcon />
          </View>
        </View>
      ) : (
        <View style={styles.draftAttachmentFileWrap}>
          <FileIcon />
        </View>
      )}
      <View style={styles.draftAttachmentOverlay}>
        <Text style={styles.draftAttachmentName} numberOfLines={1}>
          {item.fileName}
        </Text>
        <Text style={styles.draftAttachmentMeta}>
          {item.size
            ? `${item.kind === 'video' ? 'Video' : item.kind === 'file' ? 'File' : 'Image'} • ${formatSize(item.size)}`
            : item.kind === 'video'
            ? 'Video'
            : item.kind === 'file'
            ? 'File'
            : 'Image'}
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
  onClearConversation,
  onDeleteMessages,
  onPressProfile,
  onSendMessage,
  onTypingChange,
  onPressSharedContent,
  sending,
  typingUserName,
}: ChatConversationScreenProps) => {
  const {isDarkMode, themeMode} = useTheme();
  const insets = useSafeAreaInsets();
  const {width} = useWindowDimensions();
  const [draftText, setDraftText] = useState('');
  const [draftMedia, setDraftMedia] = useState<DraftMedia[]>([]);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showAttachSheet, setShowAttachSheet] = useState(false);
  const [showConversationActions, setShowConversationActions] = useState(false);
  const [previewAttachment, setPreviewAttachment] =
    useState<ChatAttachment | null>(null);
  const [composerHeight, setComposerHeight] = useState(46);
  const [keyboardOffset, setKeyboardOffset] = useState(0);
  const [selectedMessageIds, setSelectedMessageIds] = useState<string[]>([]);
  const [showSelectionActions, setShowSelectionActions] = useState(false);
  const [deletingMessages, setDeletingMessages] = useState(false);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const listRef = useRef<FlatList<ChatMessage> | null>(null);

  const otherParticipant = conversation.otherParticipant;
  const iconStrong = isDarkMode ? '#FFFFFF' : '#0B0D12';
  const iconMuted = isDarkMode
    ? 'rgba(255,255,255,0.72)'
    : 'rgba(11,13,18,0.66)';
  const placeholderTint = isDarkMode
    ? colors.textMuted
    : 'rgba(11,13,18,0.45)';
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
    setShowConversationActions(false);
    setSelectedMessageIds([]);
    setShowSelectionActions(false);
    onTypingChange(false);
  }, [conversation.id, onTypingChange]);

  useEffect(() => {
    const timer = setTimeout(() => {
      listRef.current?.scrollToEnd({animated: true});
    }, 40);

    return () => clearTimeout(timer);
  }, [messages.length]);

  useEffect(() => {
    const keyboardShowEvent =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const keyboardHideEvent =
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const handleKeyboardShow = (event: any) => {
      const keyboardHeight = event?.endCoordinates?.height || 0;
      setKeyboardOffset(Math.max(0, keyboardHeight - insets.bottom));
    };

    const handleKeyboardHide = () => {
      setKeyboardOffset(0);
    };

    const showSubscription = Keyboard.addListener(
      keyboardShowEvent,
      handleKeyboardShow,
    );
    const hideSubscription = Keyboard.addListener(
      keyboardHideEvent,
      handleKeyboardHide,
    );

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, [insets.bottom]);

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
    if (selectedMessageIds.length > 0) {
      return `${selectedMessageIds.length} selected`;
    }

    if (typingUserName) {
      return `${typingUserName} is typing...`;
    }

    return otherParticipant.email || 'Realtime conversation';
  }, [otherParticipant.email, selectedMessageIds.length, typingUserName]);

  const selectedMessages = useMemo(
    () => messages.filter(message => selectedMessageIds.includes(message.id)),
    [messages, selectedMessageIds],
  );

  const canDeleteForEveryone =
    selectedMessages.length > 0 &&
    selectedMessages.every(
      message =>
        message.senderId === currentUserId &&
        !message.deletedForEveryoneAt &&
        message.isActive !== false,
    );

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
          fileName:
            asset.fileName ||
            `${inferAttachmentKind(asset.type || '')}-${Date.now()}.${(
              asset.type?.split?.('/')?.[1] || 'bin'
            ).replace(/[^a-zA-Z0-9]/g, '')}`,
          type: asset.type || 'application/octet-stream',
          kind: inferAttachmentKind(asset.type || ''),
          width: asset.width,
          height: asset.height,
          size: asset.fileSize,
          duration: asset.duration,
          progress: 0,
          status: 'ready' as const,
        })),
    ]);
  }, []);

  const appendDocumentAssets = useCallback((assets?: any[]) => {
    if (!assets?.length) {
      return;
    }

    setDraftMedia(current => [
      ...current,
      ...assets
        .filter(asset => asset?.uri || asset?.fileCopyUri)
        .map(asset => {
          const mimeType = asset.type || 'application/octet-stream';

          return {
            id: `${asset.fileCopyUri || asset.uri}-${Date.now()}-${Math.random()}`,
            uri: asset.fileCopyUri || asset.uri,
            fileName:
              asset.name ||
              `file-${Date.now()}.${(mimeType.split('/')?.[1] || 'bin').replace(
                /[^a-zA-Z0-9]/g,
                '',
              )}`,
            type: mimeType,
            kind: inferAttachmentKind(mimeType),
            size: asset.size || undefined,
            progress: 0,
            status: 'ready' as const,
          };
        }),
    ]);
  }, []);

  const handleOpenGallery = useCallback(async () => {
    setShowAttachSheet(false);
    const result = await launchImageLibrary({
      mediaType: 'mixed',
      selectionLimit: 6,
      quality: 0.9,
      includeExtra: true,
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

  const handleOpenFiles = useCallback(async () => {
    setShowAttachSheet(false);

    try {
      const result = await pick({
        allowMultiSelection: true,
        type: [types.allFiles],
      });

      appendDocumentAssets(result);
    } catch (error) {
      if (
        isErrorWithCode(error) &&
        error.code === errorCodes.OPERATION_CANCELED
      ) {
        return;
      }

      Alert.alert(
        'Files unavailable',
        error instanceof Error ? error.message : 'Unable to open files.',
      );
    }
  }, [appendDocumentAssets]);

  const handleOpenCamera = useCallback(async () => {
    setShowAttachSheet(false);
    const result = await launchCamera({
      mediaType: 'photo',
      quality: 0.9,
      saveToPhotos: true,
      includeExtra: true,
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

  const handleOpenVideoCamera = useCallback(async () => {
    setShowAttachSheet(false);
    const result = await launchCamera({
      mediaType: 'video',
      videoQuality: 'high',
      durationLimit: 120,
      saveToPhotos: true,
      includeExtra: true,
    });

    if (result.didCancel) {
      return;
    }

    if (result.errorCode) {
      Alert.alert(
        'Camera unavailable',
        result.errorMessage || 'Unable to record video.',
      );
      return;
    }

    appendMediaAssets(result.assets);
  }, [appendMediaAssets]);

  const handleRemoveAttachment = useCallback((id: string) => {
    setDraftMedia(current => current.filter(item => item.id !== id));
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedMessageIds([]);
    setShowSelectionActions(false);
  }, []);

  const toggleSelection = useCallback((message: ChatMessage) => {
    setSelectedMessageIds(current => {
      if (current.includes(message.id)) {
        return current.filter(id => id !== message.id);
      }

      return [...current, message.id];
    });
  }, []);

  const handleMessagePress = useCallback(
    (message: ChatMessage) => {
      if (selectedMessageIds.length > 0) {
        toggleSelection(message);
      }
    },
    [selectedMessageIds.length, toggleSelection],
  );

  const handleMessageLongPress = useCallback(
    (message: ChatMessage) => {
      toggleSelection(message);
    },
    [toggleSelection],
  );

  const handleDeleteSelectedMessages = useCallback(
    async (scope: 'self' | 'everyone') => {
      if (selectedMessageIds.length === 0) {
        return;
      }

      try {
        setDeletingMessages(true);
        await onDeleteMessages({
          messageIds: selectedMessageIds,
          scope,
        });
        clearSelection();
      } catch (error) {
        Alert.alert(
          'Delete failed',
          error instanceof Error
            ? error.message
            : 'Unable to delete the selected messages.',
        );
      } finally {
        setDeletingMessages(false);
      }
    },
    [clearSelection, onDeleteMessages, selectedMessageIds],
  );

  const handleClearChat = useCallback(async () => {
    try {
      await onClearConversation();
      setShowConversationActions(false);
      clearSelection();
    } catch (error) {
      Alert.alert(
        'Clear failed',
        error instanceof Error ? error.message : 'Unable to clear this chat.',
      );
    }
  }, [clearSelection, onClearConversation]);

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
          ? uploadedAttachments.every(
              attachment =>
                attachment.kind === 'image' ||
                attachment.resourceType === 'image',
            ) && !nextText
            ? 'image'
            : 'media'
          : isEmojiOnlyMessage(nextText)
          ? 'emoji'
          : 'text';

      await onSendMessage({
        text: nextText,
        attachments:
          uploadedAttachments.length > 0
            ? uploadedAttachments
            : draftMedia.map(item => buildDraftAttachment(item)),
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
          selected={selectedMessageIds.includes(item.id)}
          selectionEnabled={selectedMessageIds.length > 0}
          onPressMessage={handleMessagePress}
          onLongPressMessage={handleMessageLongPress}
          onPressSharedContent={onPressSharedContent}
        />
      );
    },
    [
      currentUserId,
      handleMessageLongPress,
      handleMessagePress,
      maxBubbleWidth,
      selectedMessageIds,
      onPressSharedContent,
    ],
  );

  return (
    <View key={themeMode} style={[styles.root, !isDarkMode ? styles.rootLight : null]}>
      <StatusBar
        barStyle={isDarkMode ? 'light-content' : 'dark-content'}
        backgroundColor="transparent"
        translucent
      />

      <View style={[styles.background, !isDarkMode ? styles.backgroundLight : null]}>
        {/* Use paddingTop from insets so content clears the notch */}
        <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
          <View style={styles.keyboardWrap}>
            <View style={styles.card}>
              <View style={[styles.headerRow, !isDarkMode ? styles.headerRowLight : null]}>
                <Pressable
                  onPress={() => {
                    if (selectedMessageIds.length > 0) {
                      clearSelection();
                      return;
                    }

                    onBack();
                  }}
                  hitSlop={8}
                  style={[styles.backButton, !isDarkMode ? styles.backButtonLight : null]}>
                  <BackArrowIcon color={iconStrong} />
                </Pressable>

                <Pressable
                  style={styles.headerProfile}
                  onPress={onPressProfile}
                  disabled={!onPressProfile}>
                  <View style={styles.avatar}>
                    <Text style={styles.avatarText}>{avatarLabel}</Text>
                  </View>
                  <View style={styles.headerText}>
                    <Text
                      style={[styles.chatName, !isDarkMode ? styles.chatNameLight : null]}
                      numberOfLines={1}>
                      {otherParticipant.displayName || otherParticipant.email}
                    </Text>
                    <Text
                      style={[
                        styles.chatStatus,
                        !isDarkMode ? styles.chatStatusLight : null,
                      ]}
                      numberOfLines={1}>
                      {headerStatus}
                    </Text>
                  </View>
                </Pressable>

                <View style={styles.headerActions}>
                  {selectedMessageIds.length > 0 ? (
                    <>
                      <Pressable
                        style={[
                          styles.headerActionButton,
                          !isDarkMode ? styles.headerActionButtonLight : null,
                        ]}
                        onPress={() => setShowSelectionActions(true)}>
                        <DotsVerticalIcon color={iconStrong} />
                      </Pressable>
                      <Pressable
                        style={[
                          styles.headerActionButton,
                          !isDarkMode ? styles.headerActionButtonLight : null,
                        ]}
                        onPress={clearSelection}>
                        <CloseIcon size={16} color={iconStrong} />
                      </Pressable>
                    </>
                  ) : (
                    <Pressable
                      style={[
                        styles.headerActionButton,
                        !isDarkMode ? styles.headerActionButtonLight : null,
                      ]}
                      onPress={() => setShowConversationActions(true)}>
                      <DotsVerticalIcon color={iconStrong} />
                    </Pressable>
                  )}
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
                    <View style={[styles.dayChip, !isDarkMode ? styles.dayChipLight : null]}>
                      <Text
                        style={[
                          styles.dayChipText,
                          !isDarkMode ? styles.dayChipTextLight : null,
                        ]}>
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
                        style={[
                          styles.typingBubble,
                          !isDarkMode ? styles.typingBubbleLight : null,
                        ]}>
                        <Text
                          style={[
                            styles.typingText,
                            !isDarkMode ? styles.typingTextLight : null,
                          ]}>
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

              {selectedMessageIds.length === 0 && draftMedia.length > 0 ? (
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

              {selectedMessageIds.length === 0 && showEmojiPicker ? (
                <Animated.View
                  entering={FadeInDown.duration(180)}
                  style={[
                    styles.inlineEmojiSheet,
                    !isDarkMode ? styles.inlineEmojiSheetLight : null,
                    {maxHeight: Math.min(320, Math.max(220, width * 0.64))},
                  ]}>
                  <View style={styles.emojiSheetHeader}>
                    <Text style={[styles.sheetTitle, !isDarkMode ? styles.sheetTitleLight : null]}>
                      Emoji
                    </Text>
                    <Pressable
                      onPress={() => setShowEmojiPicker(false)}
                      hitSlop={8}>
                      <CloseIcon size={18} color={iconStrong} />
                    </Pressable>
                  </View>
                  <ScrollView
                    style={styles.emojiSelectorWrap}
                    contentContainerStyle={styles.emojiScrollContent}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}>
                    {EMOJI_GROUPS.map(group => (
                      <View key={group.title} style={styles.emojiGroup}>
                        <Text
                          style={[
                            styles.emojiGroupTitle,
                            !isDarkMode ? styles.emojiGroupTitleLight : null,
                          ]}>
                          {group.title}
                        </Text>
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
                  !isDarkMode ? styles.composerShellLight : null,
                  {
                    marginBottom: keyboardOffset,
                    paddingBottom: Math.max(insets.bottom, spacing.xs),
                  },
                ]}>
                {selectedMessageIds.length > 0 ? (
                  <View
                    style={[
                      styles.selectionHintWrap,
                      !isDarkMode ? styles.selectionHintWrapLight : null,
                    ]}>
                    <Text
                      style={[
                        styles.selectionHintText,
                        !isDarkMode ? styles.selectionHintTextLight : null,
                      ]}>
                      Use the menu to delete selected messages.
                    </Text>
                  </View>
                ) : (
                  <View style={styles.composer}>
                    <Pressable
                      style={[
                        styles.sideComposerButton,
                        !isDarkMode ? styles.sideComposerButtonLight : null,
                      ]}
                      onPress={() => setShowAttachSheet(true)}>
                      <AttachIcon color={iconMuted} />
                    </Pressable>

                    <View style={styles.inputWrap}>
                      <TextInput
                        placeholder="Message"
                        placeholderTextColor={placeholderTint}
                        style={[
                          styles.input,
                          !isDarkMode ? styles.inputLight : null,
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
                        <EmojiIcon color={iconMuted} />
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
                        <SendPlaneIcon color="#FFFFFF" />
                      )}
                    </AnimatedPressable>
                  </View>
                )}
              </View>
            </View>
          </View>
        </SafeAreaView>
      </View>

      <Modal
        isVisible={showConversationActions}
        onBackdropPress={() => setShowConversationActions(false)}
        onBackButtonPress={() => setShowConversationActions(false)}
        style={styles.bottomModal}
        backdropOpacity={0.45}>
        <View
          style={[
            styles.sheetCard,
            !isDarkMode ? styles.sheetCardLight : null,
            {paddingBottom: Math.max(insets.bottom, spacing.md)},
          ]}>
          <View style={[styles.sheetHandle, !isDarkMode ? styles.sheetHandleLight : null]} />
          <Text style={[styles.sheetTitle, !isDarkMode ? styles.sheetTitleLight : null]}>
            Conversation options
          </Text>
          <Pressable
            style={[styles.sheetAction, !isDarkMode ? styles.sheetActionLight : null]}
            onPress={handleClearChat}>
            <Text
              style={[
                styles.sheetActionTitle,
                !isDarkMode ? styles.sheetActionTitleLight : null,
              ]}>
              Clear chat
            </Text>
            <Text
              style={[
                styles.sheetActionSubtitle,
                !isDarkMode ? styles.sheetActionSubtitleLight : null,
              ]}>
              Remove all visible messages from this chat for you, but keep the chat in the list.
            </Text>
          </Pressable>
        </View>
      </Modal>

      <Modal
        isVisible={showSelectionActions}
        onBackdropPress={() => setShowSelectionActions(false)}
        onBackButtonPress={() => setShowSelectionActions(false)}
        style={styles.bottomModal}
        backdropOpacity={0.45}>
        <View
          style={[
            styles.sheetCard,
            !isDarkMode ? styles.sheetCardLight : null,
            {paddingBottom: Math.max(insets.bottom, spacing.md)},
          ]}>
          <View style={[styles.sheetHandle, !isDarkMode ? styles.sheetHandleLight : null]} />
          <Text style={[styles.sheetTitle, !isDarkMode ? styles.sheetTitleLight : null]}>
            Selected messages
          </Text>
          <Pressable
            style={[styles.sheetAction, !isDarkMode ? styles.sheetActionLight : null]}
            disabled={deletingMessages}
            onPress={() => {
              setShowSelectionActions(false);
              handleDeleteSelectedMessages('self');
            }}>
            <Text
              style={[
                styles.sheetActionTitle,
                !isDarkMode ? styles.sheetActionTitleLight : null,
              ]}>
              Delete for me
            </Text>
            <Text
              style={[
                styles.sheetActionSubtitle,
                !isDarkMode ? styles.sheetActionSubtitleLight : null,
              ]}>
              Delete these messages from your chat only.
            </Text>
          </Pressable>
          {canDeleteForEveryone ? (
            <Pressable
              style={[styles.sheetAction, !isDarkMode ? styles.sheetActionLight : null]}
              disabled={deletingMessages}
              onPress={() => {
                setShowSelectionActions(false);
                handleDeleteSelectedMessages('everyone');
              }}>
              <Text
                style={[
                  styles.sheetActionTitle,
                  !isDarkMode ? styles.sheetActionTitleLight : null,
                ]}>
                Delete for everyone
              </Text>
              <Text
                style={[
                  styles.sheetActionSubtitle,
                  !isDarkMode ? styles.sheetActionSubtitleLight : null,
                ]}>
                Delete these messages for both participants.
              </Text>
            </Pressable>
          ) : null}
        </View>
      </Modal>

      <Modal
        isVisible={showAttachSheet}
        onBackdropPress={() => setShowAttachSheet(false)}
        onBackButtonPress={() => setShowAttachSheet(false)}
        style={styles.bottomModal}
        backdropOpacity={0.45}>
        <View
          style={[
            styles.sheetCard,
            !isDarkMode ? styles.sheetCardLight : null,
            {paddingBottom: Math.max(insets.bottom, spacing.md)},
          ]}>
          <View style={[styles.sheetHandle, !isDarkMode ? styles.sheetHandleLight : null]} />
          <Text style={[styles.sheetTitle, !isDarkMode ? styles.sheetTitleLight : null]}>
            Add to message
          </Text>
          <Pressable
            style={[styles.sheetAction, !isDarkMode ? styles.sheetActionLight : null]}
            onPress={handleOpenCamera}>
            <Text
              style={[
                styles.sheetActionTitle,
                !isDarkMode ? styles.sheetActionTitleLight : null,
              ]}>
              Camera photo
            </Text>
            <Text
              style={[
                styles.sheetActionSubtitle,
                !isDarkMode ? styles.sheetActionSubtitleLight : null,
              ]}>
              Capture a photo and send it instantly.
            </Text>
          </Pressable>
          <Pressable
            style={[styles.sheetAction, !isDarkMode ? styles.sheetActionLight : null]}
            onPress={handleOpenVideoCamera}>
            <Text
              style={[
                styles.sheetActionTitle,
                !isDarkMode ? styles.sheetActionTitleLight : null,
              ]}>
              Camera video
            </Text>
            <Text
              style={[
                styles.sheetActionSubtitle,
                !isDarkMode ? styles.sheetActionSubtitleLight : null,
              ]}>
              Record a short video and send it with a Cloudinary link.
            </Text>
          </Pressable>
          <Pressable
            style={[styles.sheetAction, !isDarkMode ? styles.sheetActionLight : null]}
            onPress={handleOpenGallery}>
            <Text
              style={[
                styles.sheetActionTitle,
                !isDarkMode ? styles.sheetActionTitleLight : null,
              ]}>
              Media library
            </Text>
            <Text
              style={[
                styles.sheetActionSubtitle,
                !isDarkMode ? styles.sheetActionSubtitleLight : null,
              ]}>
              Choose images or videos from your library.
            </Text>
          </Pressable>
          <Pressable
            style={[styles.sheetAction, !isDarkMode ? styles.sheetActionLight : null]}
            onPress={handleOpenFiles}>
            <Text
              style={[
                styles.sheetActionTitle,
                !isDarkMode ? styles.sheetActionTitleLight : null,
              ]}>
              Files
            </Text>
            <Text
              style={[
                styles.sheetActionSubtitle,
                !isDarkMode ? styles.sheetActionSubtitleLight : null,
              ]}>
              Choose documents or other files to upload and send.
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
            previewAttachment.kind === 'file' ? (
              <View style={styles.previewFileCard}>
                <FileIcon />
                <Text style={styles.previewFileName} numberOfLines={2}>
                  {previewAttachment.fileName || 'Attachment'}
                </Text>
                <Text style={styles.previewFileMeta}>
                  {previewAttachment.mimeType || 'File'}
                </Text>
              </View>
            ) : (
              <Image
                source={{
                  uri:
                    previewAttachment.kind === 'video' &&
                    previewAttachment.thumbnailUrl
                      ? previewAttachment.thumbnailUrl
                      : previewAttachment.url,
                }}
                style={styles.previewImage}
                resizeMode="contain"
              />
            )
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
  rootLight: {
    backgroundColor: '#FFFFFF',
  },
  background: {
    flex: 1,
    backgroundColor: colors.background,
  },
  backgroundLight: {
    backgroundColor: '#FFFFFF',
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
    paddingHorizontal: 4,
    paddingTop: 8,
    backgroundColor: 'transparent',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
    paddingHorizontal: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.08)',
  },
  headerRowLight: {
    borderBottomColor: 'rgba(11,13,18,0.10)',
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
  backButtonLight: {
    backgroundColor: 'rgba(11,13,18,0.05)',
    borderColor: 'rgba(11,13,18,0.12)',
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
  chatNameLight: {
    color: '#0B0D12',
  },
  chatStatus: {
    color: colors.accent,
    fontSize: 11,
    fontWeight: '600',
  },
  chatStatusLight: {
    color: 'rgba(11,13,18,0.62)',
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
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  headerActionButtonLight: {
    backgroundColor: 'rgba(11,13,18,0.05)',
    borderColor: 'rgba(11,13,18,0.12)',
  },
  messagesContent: {
    paddingTop: 2,
    paddingHorizontal: 12,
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
  dayChipLight: {
    backgroundColor: 'rgba(11,13,18,0.06)',
    borderColor: 'rgba(11,13,18,0.12)',
  },
  dayChipText: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  dayChipTextLight: {
    color: 'rgba(11,13,18,0.72)',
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
    backgroundColor: 'rgba(123, 97, 255, 0.16)',
    borderColor: 'rgba(123, 97, 255, 0.32)',
    borderBottomRightRadius: 8,
  },
  messageBubbleOther: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderBottomLeftRadius: 8,
  },
  messageBubbleOtherLight: {
    backgroundColor: 'rgba(11,13,18,0.04)',
    borderColor: 'rgba(11,13,18,0.12)',
  },
  messageBubbleEmoji: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  messageBubbleSelectable: {
    borderWidth: 1.5,
  },
  messageBubbleSelected: {
    borderColor: colors.accent,
    backgroundColor: 'rgba(111, 169, 255, 0.28)',
  },
  messageText: {
    color: colors.textPrimary,
    fontSize: 15,
    lineHeight: 22,
  },
  messageTextLight: {
    color: '#0B0D12',
  },
  deletedMessageText: {
    color: colors.textMuted,
    fontSize: 14,
    fontStyle: 'italic',
  },
  deletedMessageTextLight: {
    color: 'rgba(11,13,18,0.56)',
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
  videoCard: {
    width: 196,
    height: 150,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  videoPreview: {
    width: '100%',
    height: '100%',
  },
  videoFallback: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  videoOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    top: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.24)',
    gap: 8,
  },
  videoMetaText: {
    color: colors.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  fileList: {
    gap: 8,
  },
  fileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  fileCardLight: {
    backgroundColor: 'rgba(11,13,18,0.04)',
    borderColor: 'rgba(11,13,18,0.12)',
  },
  fileMeta: {
    flex: 1,
  },
  fileName: {
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  fileNameLight: {
    color: '#0B0D12',
  },
  fileInfo: {
    color: colors.textSecondary,
    fontSize: 11,
    marginTop: 2,
  },
  fileInfoLight: {
    color: 'rgba(11,13,18,0.62)',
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
  messageTimeLight: {
    color: 'rgba(11,13,18,0.54)',
  },
  messageTicks: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
  },
  messageTicksLight: {
    color: 'rgba(11,13,18,0.54)',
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
  typingBubbleLight: {
    backgroundColor: 'rgba(11,13,18,0.06)',
    borderColor: 'rgba(11,13,18,0.12)',
  },
  typingText: {
    color: colors.textMuted,
    fontSize: 12,
    fontStyle: 'italic',
  },
  typingTextLight: {
    color: 'rgba(11,13,18,0.56)',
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
  inlineEmojiSheetLight: {
    backgroundColor: '#FFFFFF',
    borderColor: 'rgba(11,13,18,0.10)',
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
  draftAttachmentVideoWrap: {
    width: '100%',
    height: '100%',
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  draftAttachmentVideoOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.24)',
  },
  draftAttachmentFileWrap: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.08)',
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
    paddingTop: 10,
    paddingHorizontal: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.08)',
  },
  composerShellLight: {
    borderTopColor: 'rgba(11,13,18,0.10)',
  },
  selectionHintWrap: {
    minHeight: 46,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: spacing.md,
  },
  selectionHintWrapLight: {
    backgroundColor: 'rgba(11,13,18,0.04)',
    borderColor: 'rgba(11,13,18,0.12)',
  },
  selectionHintText: {
    color: colors.textSecondary,
    fontSize: 13,
    textAlign: 'center',
  },
  selectionHintTextLight: {
    color: 'rgba(11,13,18,0.66)',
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
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  sideComposerButtonLight: {
    backgroundColor: 'rgba(11,13,18,0.05)',
    borderColor: 'rgba(11,13,18,0.12)',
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
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    fontSize: 15,
    lineHeight: 20,
    textAlignVertical: 'top',
  },
  inputLight: {
    backgroundColor: 'rgba(11,13,18,0.04)',
    borderColor: 'rgba(11,13,18,0.12)',
    color: '#0B0D12',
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
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: spacing.md,
    paddingHorizontal: spacing.md,
    backgroundColor: '#1C1F2E',
    borderTopWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  sheetCardLight: {
    backgroundColor: '#FFFFFF',
    borderColor: 'rgba(11,13,18,0.10)',
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 48,
    height: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.2)',
    marginBottom: spacing.md,
  },
  sheetHandleLight: {
    backgroundColor: 'rgba(11,13,18,0.20)',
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
    marginBottom: spacing.sm,
  },
  sheetTitleLight: {
    color: '#0B0D12',
  },
  sheetAction: {
    paddingVertical: spacing.md,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.08)',
  },
  sheetActionLight: {
    borderTopColor: 'rgba(11,13,18,0.10)',
  },
  sheetActionTitle: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  sheetActionTitleLight: {
    color: '#0B0D12',
  },
  sheetActionSubtitle: {
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 4,
  },
  sheetActionSubtitleLight: {
    color: 'rgba(11,13,18,0.62)',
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
  emojiGroupTitleLight: {
    color: 'rgba(11,13,18,0.66)',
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
  previewFileCard: {
    width: '84%',
    borderRadius: 24,
    paddingHorizontal: 20,
    paddingVertical: 24,
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  previewFileName: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  previewFileMeta: {
    color: colors.textSecondary,
    fontSize: 13,
    textAlign: 'center',
  },
});

export default ChatConversationScreen;
