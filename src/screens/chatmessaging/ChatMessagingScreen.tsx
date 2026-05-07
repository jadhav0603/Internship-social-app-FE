import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import auth from '@react-native-firebase/auth';
import {useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {Alert} from 'react-native';
import {type Socket} from 'socket.io-client';
import {RootStackParamList} from '../../navigation/RootNavigator';
import {getBackendUserProfile} from '../../services/backendAuth';
import {
  ensureConversation,
  fetchChatUsers,
  fetchConversationDetail,
  fetchConversations,
  sendChatMessage,
  type ChatAttachment,
  type ChatConversationSummary,
  type ChatDirectoryUser,
  type ChatMessage,
} from '../../services/chatmessaging/chatApi';
import {
  connectChatSocket,
  emitTypingState,
  emitReadState,
  joinConversationRoom,
  leaveConversationRoom,
  sendRealtimeMessage,
  type ConversationUpdatePayload,
  type MessageStatusPayload,
  type RealtimeMessagePayload,
  type TypingPayload,
} from '../../services/chatmessaging/chatSocket';
import {useChatStore} from '../../store/chatStore';
import ChatConversationScreen from './ChatConversationScreen';
import ChatListScreen from './ChatListScreen';

type DeliveryStatus = NonNullable<ChatMessage['deliveryStatus']>;

const sortConversations = (items: ChatConversationSummary[]) =>
  [...items].sort((left, right) => {
    const leftTime = left.lastMessage?.createdAt || left.updatedAt;
    const rightTime = right.lastMessage?.createdAt || right.updatedAt;

    return new Date(rightTime).getTime() - new Date(leftTime).getTime();
  });

const upsertConversationSummary = (
  items: ChatConversationSummary[],
  conversation: ChatConversationSummary,
) => {
  const filtered = items.filter(item => item.id !== conversation.id);
  return sortConversations([conversation, ...filtered]);
};

const upsertMessage = (items: ChatMessage[], message: ChatMessage) => {
  const next = items.filter(item => item.id !== message.id);
  next.push(message);

  return next.sort(
    (left, right) =>
      new Date(left.createdAt).getTime() - new Date(right.createdAt).getTime(),
  );
};

const applyReceiptWindowToMessage = (
  message: ChatMessage,
  currentUserId: string,
  receiptWindow: {
    deliveredAt?: string | null;
    seenAt?: string | null;
  },
): ChatMessage => {
  if (message.senderId !== currentUserId) {
    return message;
  }

  if (message.deliveryStatus === 'failed' || message.deliveryStatus === 'sending') {
    return message;
  }

  const messageTime = new Date(message.createdAt).getTime();
  const seenTime = receiptWindow.seenAt
    ? new Date(receiptWindow.seenAt).getTime()
    : Number.NaN;
  const deliveredTime = receiptWindow.deliveredAt
    ? new Date(receiptWindow.deliveredAt).getTime()
    : Number.NaN;

  if (Number.isFinite(seenTime) && messageTime <= seenTime) {
    return {
      ...message,
      deliveryStatus: 'seen',
      deliveredAt:
        message.deliveredAt || receiptWindow.deliveredAt || receiptWindow.seenAt,
      seenAt: receiptWindow.seenAt || message.seenAt || null,
    };
  }

  if (Number.isFinite(deliveredTime) && messageTime <= deliveredTime) {
    return {
      ...message,
      deliveryStatus: 'received',
      deliveredAt: receiptWindow.deliveredAt || message.deliveredAt || null,
    };
  }

  return {
    ...message,
    deliveryStatus: 'sent',
  };
};

const applyConversationReceipts = (
  items: ChatMessage[],
  conversation: ChatConversationSummary,
  currentUserId: string,
): ChatMessage[] =>
  items.map(message =>
    applyReceiptWindowToMessage(message, currentUserId, {
      deliveredAt: conversation.otherParticipantLastDeliveredAt,
      seenAt: conversation.otherParticipantLastReadAt,
    }),
  );

const applyStatusPayload = (
  items: ChatMessage[],
  payload: MessageStatusPayload,
  currentUserId: string,
): ChatMessage[] =>
  items.map(message =>
    applyReceiptWindowToMessage(message, currentUserId, {
      deliveredAt: payload.deliveredAt,
      seenAt: payload.seenAt,
    }),
  );

const replaceMessage = (
  items: ChatMessage[],
  targetId: string,
  replacement: ChatMessage,
) => {
  const next = items.map(item => (item.id === targetId ? replacement : item));
  return next.sort(
    (left, right) =>
      new Date(left.createdAt).getTime() - new Date(right.createdAt).getTime(),
  );
};

const createTempMessage = (
  conversationId: string,
  currentUserId: string,
  payload: {
    text: string;
    attachments: ChatAttachment[];
    type: 'text' | 'media' | 'image' | 'emoji';
  },
): ChatMessage => {
  const now = new Date().toISOString();

  return {
    id: `temp-${Date.now()}-${Math.random()}`,
    conversationId,
    sessionId: 'pending',
    senderId: currentUserId,
    type: payload.type,
    text: payload.text,
    attachments: payload.attachments,
    editedAt: null,
    deletedForEveryoneAt: null,
    deletedForEveryoneBy: null,
    deletedForSelfAt: null,
    deliveryStatus: 'sending',
    seenAt: null,
    createdAt: now,
    updatedAt: now,
  };
};

const buildOptimisticConversation = (
  conversation: ChatConversationSummary,
  message: ChatMessage,
): ChatConversationSummary => ({
  ...conversation,
  lastMessage: {
    messageId: message.id,
    sessionId: message.sessionId,
    senderId: message.senderId,
    type: message.type,
    textPreview:
      message.text ||
      (message.type === 'image'
        ? 'Photo'
        : message.type === 'media'
        ? 'Media message'
        : 'Message'),
    createdAt: message.createdAt,
  },
  updatedAt: message.updatedAt,
});

const ChatMessagingScreen = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const {setTotalUnread} = useChatStore();
  const [currentUserId, setCurrentUserId] = useState('');
  const [conversations, setConversations] = useState<ChatConversationSummary[]>([]);
  const [users, setUsers] = useState<ChatDirectoryUser[]>([]);
  const [selectedConversation, setSelectedConversation] =
    useState<ChatConversationSummary | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [directoryLoading, setDirectoryLoading] = useState(true);
  const [conversationLoading, setConversationLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [typingUserName, setTypingUserName] = useState<string | null>(null);
  const socketRef = useRef<Socket | null>(null);
  const selectedConversationRef = useRef<ChatConversationSummary | null>(null);
  const currentUserIdRef = useRef('');
  const typingStateRef = useRef(false);
  const lastReadAtRef = useRef<string | null>(null);

  useEffect(() => {
    selectedConversationRef.current = selectedConversation;
  }, [selectedConversation]);

  useEffect(() => {
    currentUserIdRef.current = currentUserId;
  }, [currentUserId]);

  const refreshChatDirectory = useCallback(async () => {
    setDirectoryLoading(true);

    try {
      const [conversationResponse, directoryUsers] = await Promise.all([
        fetchConversations(),
        fetchChatUsers(),
      ]);

      const sorted = sortConversations(conversationResponse.items);
      setConversations(sorted);
      setUsers(directoryUsers);
      // Update global unread badge
      const total = sorted.reduce((sum, c) => sum + (c.unreadCount || 0), 0);
      setTotalUnread(total);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Unable to refresh chats right now.';
      Alert.alert('Chat unavailable', message);
    } finally {
      setDirectoryLoading(false);
    }
  }, [setTotalUnread]);

  const applyRealtimePayload = useCallback((payload: RealtimeMessagePayload) => {
    setConversations(current => {
      const updated = upsertConversationSummary(current, payload.conversation);
      // Keep global unread badge in sync
      const total = updated.reduce((sum, c) => sum + (c.unreadCount || 0), 0);
      setTotalUnread(total);
      return updated;
    });

    if (selectedConversationRef.current?.id !== payload.conversationId) {
      return;
    }

    setSelectedConversation(payload.conversation);
    setMessages(current =>
      applyConversationReceipts(
        upsertMessage(current, payload.message),
        payload.conversation,
        currentUserIdRef.current,
      ),
    );
  }, [setTotalUnread]);

  const markSelectedConversationRead = useCallback((readAt?: string | null) => {
    const activeConversationId = selectedConversationRef.current?.id;

    if (!activeConversationId || !socketRef.current?.connected) {
      return;
    }

    if (readAt && lastReadAtRef.current) {
      const nextReadAt = new Date(readAt).getTime();
      const previousReadAt = new Date(lastReadAtRef.current).getTime();

      if (
        Number.isFinite(nextReadAt) &&
        Number.isFinite(previousReadAt) &&
        nextReadAt <= previousReadAt
      ) {
        return;
      }
    }

    const nextReadAt = readAt || new Date().toISOString();
    lastReadAtRef.current = nextReadAt;
    emitReadState(socketRef.current, activeConversationId, nextReadAt);
  }, []);

  useEffect(() => {
    let active = true;

    const bootstrapChat = async () => {
      try {
        const currentUser = auth().currentUser;
        if (!currentUser) {
          return;
        }

        const token = await currentUser.getIdToken();
        const backendUser = await getBackendUserProfile(token);

        if (!active) {
          return;
        }

        setCurrentUserId(backendUser.id);
        const socket = connectChatSocket(token);
        socketRef.current = socket;

        socket.on('chat:message:new', (payload: RealtimeMessagePayload) => {
          applyRealtimePayload(payload);

          if (
            payload.conversationId === selectedConversationRef.current?.id &&
            payload.message.senderId !== currentUserIdRef.current
          ) {
            markSelectedConversationRead(payload.message.createdAt);
          }
        });
        // NOTE: chat:message:sent is intentionally NOT wired here.
        // The sender already handles the confirmed message via the socket ack
        // inside sendRealtimeMessage(). Wiring both caused messages to appear twice.
        socket.on('chat:message:status', (payload: MessageStatusPayload) => {
          if (payload.conversationId !== selectedConversationRef.current?.id) {
            return;
          }

          setMessages(current =>
            applyStatusPayload(current, payload, currentUserIdRef.current),
          );
        });
        socket.on('chat:conversation:update', (payload: ConversationUpdatePayload) => {
          setConversations(current =>
            upsertConversationSummary(current, payload.conversation),
          );

          if (payload.conversationId !== selectedConversationRef.current?.id) {
            return;
          }

          setSelectedConversation(payload.conversation);
          setMessages(current =>
            applyConversationReceipts(
              current,
              payload.conversation,
              currentUserIdRef.current,
            ),
          );
        });
        socket.on('chat:typing', (payload: TypingPayload) => {
          if (payload.conversationId !== selectedConversationRef.current?.id) {
            return;
          }

          if (payload.user.id === currentUserIdRef.current) {
            return;
          }

          setTypingUserName(
            payload.isTyping ? payload.user.displayName || payload.user.email : null,
          );
        });
        socket.on('disconnect', () => {
          setTypingUserName(null);
        });

        await refreshChatDirectory();
      } catch (error) {
        if (!active) {
          return;
        }

        const message =
          error instanceof Error
            ? error.message
            : 'Unable to start messaging right now.';
        Alert.alert('Chat unavailable', message);
        setDirectoryLoading(false);
      }
    };

    bootstrapChat();

    return () => {
      active = false;

      if (selectedConversationRef.current && socketRef.current?.connected) {
        leaveConversationRoom(
          socketRef.current,
          selectedConversationRef.current.id,
        );
      }

      socketRef.current?.disconnect();
      socketRef.current = null;
    };
  }, [applyRealtimePayload, markSelectedConversationRead, refreshChatDirectory]);

  const openConversation = useCallback(
    async (params: {conversationId?: string; participantUserId?: string}) => {
      setConversationLoading(true);
      setTypingUserName(null);
      typingStateRef.current = false;

      try {
        let targetConversation =
          conversations.find(item => item.id === params.conversationId) || null;

        if (!targetConversation && params.participantUserId) {
          targetConversation = await ensureConversation(params.participantUserId);
          setConversations(current =>
            upsertConversationSummary(current, targetConversation!),
          );
          setUsers(current =>
            current.map(user =>
              user.id === params.participantUserId
                ? {...user, existingConversationId: targetConversation!.id}
                : user,
            ),
          );
        }

        if (!targetConversation) {
          throw new Error('Conversation not found.');
        }

        if (
          selectedConversationRef.current &&
          selectedConversationRef.current.id !== targetConversation.id &&
          socketRef.current?.connected
        ) {
          leaveConversationRoom(
            socketRef.current,
            selectedConversationRef.current.id,
          );
        }

        const detail = socketRef.current?.connected
          ? await joinConversationRoom(socketRef.current, targetConversation.id)
          : await fetchConversationDetail(targetConversation.id);

        setSelectedConversation(detail.conversation);
        setConversations(current =>
          upsertConversationSummary(current, detail.conversation),
        );
        lastReadAtRef.current =
          detail.readState?.lastReadAt || new Date().toISOString();
        setMessages(
          applyConversationReceipts(
            detail.messages.items,
            detail.conversation,
            currentUserIdRef.current,
          ),
        );
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : 'Unable to open this conversation.';
        Alert.alert('Unable to open chat', message);
      } finally {
        setConversationLoading(false);
      }
    },
    [conversations],
  );

  const handleBackFromConversation = useCallback(() => {
    if (selectedConversationRef.current && socketRef.current?.connected) {
      leaveConversationRoom(socketRef.current, selectedConversationRef.current.id);
    }

    setTypingUserName(null);
    typingStateRef.current = false;
    lastReadAtRef.current = null;
    setMessages([]);
    setSelectedConversation(null);
  }, []);

  const handleTypingChange = useCallback((isTyping: boolean) => {
    if (!selectedConversationRef.current || !socketRef.current?.connected) {
      return;
    }

    if (typingStateRef.current === isTyping) {
      return;
    }

    typingStateRef.current = isTyping;

    emitTypingState(
      socketRef.current,
      selectedConversationRef.current.id,
      isTyping,
    );
  }, []);

  const handleSendMessage = useCallback(
    async (payload: {
      text: string;
      attachments: ChatAttachment[];
      type: 'text' | 'media' | 'image' | 'emoji';
    }) => {
      if (!selectedConversationRef.current || !currentUserIdRef.current) {
        return;
      }

      const activeConversation = selectedConversationRef.current;
      const optimisticMessage = createTempMessage(
        activeConversation.id,
        currentUserIdRef.current,
        payload,
      );

      setSending(true);
      setMessages(current => upsertMessage(current, optimisticMessage));
      setSelectedConversation(current =>
        current ? buildOptimisticConversation(current, optimisticMessage) : current,
      );
      setConversations(current =>
        upsertConversationSummary(
          current,
          buildOptimisticConversation(activeConversation, optimisticMessage),
        ),
      );

      try {
        if (socketRef.current?.connected) {
          const realtimePayload = await sendRealtimeMessage(socketRef.current, {
            conversationId: activeConversation.id,
            text: payload.text,
            attachments: payload.attachments,
            type: payload.type,
          });

          setSelectedConversation(realtimePayload.conversation);
          setConversations(current =>
            upsertConversationSummary(current, realtimePayload.conversation),
          );
          setMessages(current =>
            applyConversationReceipts(
              replaceMessage(current, optimisticMessage.id, realtimePayload.message),
              realtimePayload.conversation,
              currentUserIdRef.current,
            ),
          );
          return;
        }

        const response = await sendChatMessage(activeConversation.id, {
          text: payload.text,
          attachments: payload.attachments,
          type: payload.type,
        });

        const nextConversation = {
          ...activeConversation,
          lastMessage: {
            messageId: response.message.id,
            sessionId: response.session.id,
            senderId: response.message.senderId,
            type: response.message.type,
            textPreview: response.message.text || (response.message.type === 'image' ? 'Photo' : 'Media message'),
            createdAt: response.message.createdAt,
          },
          updatedAt: response.message.updatedAt,
        };

        setSelectedConversation(nextConversation);
        setConversations(current =>
          upsertConversationSummary(current, nextConversation),
        );
        setMessages(current =>
          replaceMessage(current, optimisticMessage.id, {
            ...response.message,
            deliveryStatus: response.message.seenAt ? 'seen' : 'sent',
          }),
        );
      } catch (error) {
        setMessages(current =>
          current.map(message =>
            message.id === optimisticMessage.id
              ? {...message, deliveryStatus: 'failed'}
              : message,
          ),
        );
        throw error;
      } finally {
        setSending(false);
      }
    },
    [],
  );

  const screen = useMemo(() => {
    if (!selectedConversation) {
      return (
        <ChatListScreen
          conversations={conversations}
          users={users}
          loading={directoryLoading}
          onBack={() => navigation.goBack()}
          onRefresh={refreshChatDirectory}
          onOpenConversation={openConversation}
          onConversationUpdate={refreshChatDirectory}
        />
      );
    }

    return (
      <ChatConversationScreen
        conversation={selectedConversation}
        messages={messages}
        currentUserId={currentUserId}
        loading={conversationLoading}
        sending={sending}
        typingUserName={typingUserName}
        onBack={handleBackFromConversation}
        onTypingChange={handleTypingChange}
        onSendMessage={handleSendMessage}
      />
    );
  }, [
    conversations,
    conversationLoading,
    currentUserId,
    directoryLoading,
    handleBackFromConversation,
    handleSendMessage,
    handleTypingChange,
    messages,
    navigation,
    openConversation,
    refreshChatDirectory,
    selectedConversation,
    sending,
    typingUserName,
    users,
  ]);

  return screen;
};

export default ChatMessagingScreen;
