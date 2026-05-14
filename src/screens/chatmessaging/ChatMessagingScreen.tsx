import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import auth from '@react-native-firebase/auth';
import {
  type RouteProp,
  useNavigation,
  useRoute,
} from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Alert } from 'react-native';
import { RootStackParamList } from '../../navigation/RootNavigator';
import { getBackendUserProfile } from '../../services/backendAuth';
import {
  clearConversation,
  deleteConversationMessages,
  deleteConversation,
  ensureConversation,
  fetchChatUsers,
  fetchConversations,
  sendChatMessage,
  type ChatAttachment,
  type ChatConversationSummary,
  type ChatDirectoryUser,
  type ChatMessage,
} from '../../services/chatmessaging/chatApi';
import {
  ensureChatSocketConnected,
  emitTypingState,
  emitReadState,
  joinConversationRoom,
  leaveConversationRoom,
  reloadTrackedConversationState,
  sendRealtimeMessage,
  subscribeToChatSocketEvent,
  subscribeToChatSocketLifecycle,
  type ConversationUpdatePayload,
  type MessageUpdatePayload,
  type MessageStatusPayload,
  type RealtimeMessagePayload,
  type TypingPayload,
} from '../../services/chatmessaging/chatSocketManager';
import { CHAT_SOCKET_EVENTS } from '../../services/chatmessaging/socketEvents';
import { useChatStore } from '../../store/chatStore';
import ChatConversationScreen from './ChatConversationScreen';
import ChatListScreen from './ChatListScreen';

const sortConversations = (items: ChatConversationSummary[]) =>
  [...items].sort((left, right) => {
    if (Boolean(left.isPinned) !== Boolean(right.isPinned)) {
      return left.isPinned ? -1 : 1;
    }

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
  const next = items.filter(item => {
    if (item.id === message.id) {
      return false;
    }

    if (
      item.clientMessageId &&
      message.clientMessageId &&
      item.clientMessageId === message.clientMessageId
    ) {
      return false;
    }

    return true;
  });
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

  if (
    message.deliveryStatus === 'failed' ||
    message.deliveryStatus === 'sending'
  ) {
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
        message.deliveredAt ||
        receiptWindow.deliveredAt ||
        receiptWindow.seenAt,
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
  const next = items.map(item => {
    if (item.id === targetId) {
      return replacement;
    }

    if (
      replacement.clientMessageId &&
      item.clientMessageId &&
      item.clientMessageId === replacement.clientMessageId
    ) {
      return replacement;
    }

    return item;
  });
  return next.sort(
    (left, right) =>
      new Date(left.createdAt).getTime() - new Date(right.createdAt).getTime(),
  );
};

const applyMessageUpdate = (
  items: ChatMessage[],
  payload: MessageUpdatePayload,
  currentUserId: string,
) => {
  if (payload.action === 'edit' && payload.message) {
    return replaceMessage(items, payload.message.id, payload.message);
  }

  if (payload.action === 'delete:self') {
    if (payload.actorUserId && payload.actorUserId !== currentUserId) {
      return items;
    }

    const deletedIds = new Set(payload.messageIds);
    return items.filter(item => !deletedIds.has(item.id));
  }

  if (payload.action === 'delete:everyone') {
    const replacements = new Map(
      (payload.messages || []).map(message => [message.id, message]),
    );
    return items.map(item => replacements.get(item.id) || item);
  }

  return items;
};

const createTempMessage = (
  conversationId: string,
  currentUserId: string,
  clientMessageId: string,
  payload: {
    text: string;
    attachments: ChatAttachment[];
    type: 'text' | 'media' | 'image' | 'emoji' | 'shared_content';
  },
): ChatMessage => {
  const now = new Date().toISOString();

  return {
    id: `temp-${Date.now()}-${Math.random()}`,
    conversationId,
    sessionId: 'pending',
    senderId: currentUserId,
    clientMessageId,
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

const isPendingConversation = (conversation?: ChatConversationSummary | null) =>
  Boolean(conversation?.isPending || !conversation?.id);

const isMessagingBlockedError = (error: unknown) =>
  error instanceof Error &&
  error.message.toLowerCase().includes('no longer message this account');

const buildPendingConversationSummary = (
  user: ChatDirectoryUser,
): ChatConversationSummary => {
  const now = new Date().toISOString();

  return {
    id: '',
    conversationKey: (user.email || user.id).toLowerCase(),
    participants: [
      {
        id: user.id,
        firebaseUid: user.firebaseUid,
        email: user.email,
        displayName: user.displayName,
        photoURL: user.photoURL,
      },
    ],
    otherParticipant: {
      id: user.id,
      firebaseUid: user.firebaseUid,
      email: user.email,
      displayName: user.displayName,
      photoURL: user.photoURL,
    },
    lastMessage: null,
    unreadCount: 0,
    isVisible: true,
    clearedAt: null,
    isPending: true,
    messagingBlocked: false,
    messagingBlockedReason: null,
    participantUserId: user.id,
    otherParticipantLastReadAt: null,
    otherParticipantLastDeliveredAt: null,
    createdAt: now,
    updatedAt: now,
  };
};

const ChatMessagingScreen = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'Messenger'>>();
  const routeConversationId = route.params?.conversationId?.trim() || '';
  const routeParticipantUserId = route.params?.participantUserId?.trim() || '';
  const routeParticipantDisplayName =
    route.params?.participantDisplayName?.trim() || '';
  const {
    hydrateUnread,
    setActiveConversationId,
    upsertConversationPreferences,
    upsertConversationUnread,
  } = useChatStore();
  const [currentUserId, setCurrentUserId] = useState('');
  const [conversations, setConversations] = useState<ChatConversationSummary[]>(
    [],
  );
  const [users, setUsers] = useState<ChatDirectoryUser[]>([]);
  const [selectedConversation, setSelectedConversation] =
    useState<ChatConversationSummary | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [directoryLoading, setDirectoryLoading] = useState(true);
  const [conversationLoading, setConversationLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [typingUserName, setTypingUserName] = useState<string | null>(null);
  const selectedConversationRef = useRef<ChatConversationSummary | null>(null);
  const currentUserIdRef = useRef('');
  const typingStateRef = useRef(false);
  const lastReadAtRef = useRef<string | null>(null);
  const optimisticMessageIdByClientIdRef = useRef<Record<string, string>>({});
  const lastReconnectSyncAtRef = useRef<string | null>(null);
  const openedRouteTargetRef = useRef('');

  useEffect(() => {
    selectedConversationRef.current = selectedConversation;
  }, [selectedConversation]);

  useEffect(() => {
    setActiveConversationId(
      selectedConversation?.id && !isPendingConversation(selectedConversation)
        ? selectedConversation.id
        : null,
    );

    return () => {
      setActiveConversationId(null);
    };
  }, [selectedConversation, setActiveConversationId]);

  useEffect(() => {
    currentUserIdRef.current = currentUserId;
  }, [currentUserId]);

  useEffect(() => {
    hydrateUnread(conversations);
  }, [conversations, hydrateUnread]);

  useEffect(() => {
    const routeTargetKey = routeConversationId
      ? `conversation:${routeConversationId}`
      : routeParticipantUserId
      ? `participant:${routeParticipantUserId}`
      : '';

    if (!routeTargetKey) {
      openedRouteTargetRef.current = '';
      return;
    }

    if (
      openedRouteTargetRef.current &&
      openedRouteTargetRef.current !== routeTargetKey
    ) {
      openedRouteTargetRef.current = '';
    }
  }, [routeConversationId, routeParticipantUserId]);

  const refreshChatDirectory = useCallback(
    async (options?: { silent?: boolean }) => {
      setDirectoryLoading(true);

      try {
        const [conversationResponse, directoryUsers] = await Promise.all([
          fetchConversations(),
          fetchChatUsers(),
        ]);

        const sorted = sortConversations(conversationResponse.items);
        setConversations(sorted);
        setUsers(
          directoryUsers.map(user => {
            const existingConversation = sorted.find(
              conversation => conversation.otherParticipant.id === user.id,
            );

            return {
              ...user,
              existingConversationId: existingConversation?.id || null,
            };
          }),
        );
        hydrateUnread(sorted);
      } catch (error) {
        if (!options?.silent) {
          const message =
            error instanceof Error
              ? error.message
              : 'Unable to refresh chats right now.';
          Alert.alert('Chat unavailable', message);
        }
      } finally {
        setDirectoryLoading(false);
      }
    },
    [hydrateUnread],
  );

  const applyRealtimePayload = useCallback(
    (payload: RealtimeMessagePayload) => {
      const messageWithClientId: ChatMessage = {
        ...payload.message,
        clientMessageId:
          payload.meta?.clientMessageId ||
          payload.message.clientMessageId ||
          null,
      };

      setConversations(current => {
        const updated = upsertConversationSummary(
          current,
          payload.conversation,
        );
        hydrateUnread(updated);
        return updated;
      });

      if (selectedConversationRef.current?.id !== payload.conversationId) {
        return;
      }

      setSelectedConversation(payload.conversation);
      setMessages(current =>
        applyConversationReceipts(
          upsertMessage(current, messageWithClientId),
          payload.conversation,
          currentUserIdRef.current,
        ),
      );
    },
    [hydrateUnread],
  );

  const syncSelectedConversationState = useCallback(
    async (conversationId: string, options?: { silent?: boolean }) => {
      if (!conversationId) {
        return;
      }

      try {
        const detail = await reloadTrackedConversationState(conversationId);

        if (selectedConversationRef.current?.id !== conversationId) {
          return;
        }

        setSelectedConversation(detail.conversation);
        setConversations(current =>
          upsertConversationSummary(current, detail.conversation),
        );
        upsertConversationUnread(
          detail.conversation.id,
          detail.conversation.unreadCount,
        );
        lastReadAtRef.current =
          detail.readState?.lastReadAt || lastReadAtRef.current;
        setMessages(
          applyConversationReceipts(
            detail.messages.items,
            detail.conversation,
            currentUserIdRef.current,
          ),
        );
      } catch (error) {
        if (!options?.silent) {
          const message =
            error instanceof Error
              ? error.message
              : 'Unable to sync this conversation.';
          Alert.alert('Unable to sync chat', message);
        }
      }
    },
    [upsertConversationUnread],
  );

  const markSelectedConversationRead = useCallback((readAt?: string | null) => {
    const activeConversationId = selectedConversationRef.current?.id;

    if (!activeConversationId) {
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
    emitReadState(activeConversationId, nextReadAt).catch(() => {});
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
        await ensureChatSocketConnected();
        await refreshChatDirectory({ silent: true });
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

    const unsubscribeMessageNew = subscribeToChatSocketEvent(
      CHAT_SOCKET_EVENTS.messageNew,
      (payload: RealtimeMessagePayload) => {
        applyRealtimePayload(payload);

        if (
          payload.conversationId === selectedConversationRef.current?.id &&
          payload.message.senderId !== currentUserIdRef.current
        ) {
          markSelectedConversationRead(payload.message.createdAt);
        }
      },
    );
    const unsubscribeMessageStatus = subscribeToChatSocketEvent(
      CHAT_SOCKET_EVENTS.messageStatus,
      (payload: MessageStatusPayload) => {
        if (payload.conversationId !== selectedConversationRef.current?.id) {
          return;
        }

        setMessages(current =>
          applyStatusPayload(current, payload, currentUserIdRef.current),
        );
      },
    );
    const unsubscribeConversationUpdate = subscribeToChatSocketEvent(
      CHAT_SOCKET_EVENTS.conversationUpdate,
      (payload: ConversationUpdatePayload) => {
        upsertConversationUnread(
          payload.conversationId,
          payload.conversation.unreadCount,
        );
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
      },
    );
    const unsubscribeMessageUpdate = subscribeToChatSocketEvent(
      CHAT_SOCKET_EVENTS.messageUpdate,
      (payload: MessageUpdatePayload) => {
        if (payload.conversationId !== selectedConversationRef.current?.id) {
          return;
        }

        setMessages(current =>
          applyMessageUpdate(current, payload, currentUserIdRef.current),
        );
      },
    );
    const unsubscribeTyping = subscribeToChatSocketEvent(
      CHAT_SOCKET_EVENTS.typing,
      (payload: TypingPayload) => {
        if (payload.conversationId !== selectedConversationRef.current?.id) {
          return;
        }

        if (payload.user.id === currentUserIdRef.current) {
          return;
        }

        setTypingUserName(
          payload.isTyping
            ? payload.user.displayName || payload.user.email
            : null,
        );
      },
    );
    const unsubscribeLifecycle = subscribeToChatSocketLifecycle(event => {
      if (event.type === 'disconnected') {
        setTypingUserName(null);
        return;
      }

      if (event.type !== 'connected') {
        return;
      }

      const syncKey = `${event.socketId}:${
        event.recovered ? 'recovered' : 'fresh'
      }`;
      if (lastReconnectSyncAtRef.current === syncKey) {
        return;
      }

      lastReconnectSyncAtRef.current = syncKey;
      refreshChatDirectory({ silent: true }).catch(() => {});

      if (selectedConversationRef.current?.id) {
        syncSelectedConversationState(selectedConversationRef.current.id, {
          silent: true,
        }).catch(() => {});
      }
    });

    bootstrapChat();

    return () => {
      active = false;

      if (selectedConversationRef.current) {
        leaveConversationRoom(selectedConversationRef.current.id).catch(
          () => {},
        );
      }

      unsubscribeMessageNew();
      unsubscribeMessageStatus();
      unsubscribeConversationUpdate();
      unsubscribeMessageUpdate();
      unsubscribeTyping();
      unsubscribeLifecycle();
    };
  }, [
    applyRealtimePayload,
    markSelectedConversationRead,
    refreshChatDirectory,
    syncSelectedConversationState,
    upsertConversationUnread,
  ]);

  useEffect(() => {
    if (
      !selectedConversation?.id ||
      isPendingConversation(selectedConversation)
    ) {
      return;
    }

    syncSelectedConversationState(selectedConversation.id, {
      silent: true,
    }).catch(() => {});
  }, [
    selectedConversation,
    selectedConversation?.id,
    syncSelectedConversationState,
  ]);

  const openConversation = useCallback(
    async (params: {
      conversationId?: string;
      participantUserId?: string;
      participantDisplayName?: string;
    }) => {
      setConversationLoading(true);
      setTypingUserName(null);
      typingStateRef.current = false;

      try {
        let targetConversation =
          conversations.find(item => item.id === params.conversationId) || null;

        if (params.conversationId) {
          if (
            selectedConversationRef.current &&
            selectedConversationRef.current.id !== params.conversationId &&
            !isPendingConversation(selectedConversationRef.current)
          ) {
            await leaveConversationRoom(selectedConversationRef.current.id);
          }

          const detail = await joinConversationRoom(params.conversationId, {
            messageLimit: 50,
          });

          setSelectedConversation(detail.conversation);
          setConversations(current =>
            upsertConversationSummary(current, detail.conversation),
          );
          upsertConversationUnread(
            detail.conversation.id,
            detail.conversation.unreadCount,
          );
          setUsers(current =>
            current.map(user =>
              user.id === detail.conversation.otherParticipant.id
                ? { ...user, existingConversationId: detail.conversation.id }
                : user,
            ),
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
          return;
        }

        if (!targetConversation && params.participantUserId) {
          let directoryUser = users.find(
            user => user.id === params.participantUserId,
          );

          if (!directoryUser) {
            try {
              const ensuredConversation = await ensureConversation(
                params.participantUserId,
              );
              targetConversation = ensuredConversation;
            } catch (error) {
              if (isMessagingBlockedError(error)) {
                throw error;
              }

              directoryUser = {
                id: params.participantUserId,
                firebaseUid: '',
                email: '',
                displayName:
                  params.participantDisplayName ||
                  routeParticipantDisplayName ||
                  'User',
                photoURL: '',
                existingConversationId: null,
                lastLoginAt: '',
              };
            }
          }

          if (
            selectedConversationRef.current?.id &&
            !isPendingConversation(selectedConversationRef.current)
          ) {
            await leaveConversationRoom(selectedConversationRef.current.id);
          }

          if (targetConversation?.id) {
            const detail = await joinConversationRoom(targetConversation.id, {
              messageLimit: 50,
            });

            setSelectedConversation(detail.conversation);
            setConversations(current =>
              upsertConversationSummary(current, detail.conversation),
            );
            upsertConversationUnread(
              detail.conversation.id,
              detail.conversation.unreadCount,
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
            return;
          }

          if (directoryUser) {
            setMessages([]);
            setSelectedConversation(
              buildPendingConversationSummary(directoryUser),
            );
            lastReadAtRef.current = null;
            return;
          }
        }

        if (!targetConversation) {
          throw new Error('Conversation not found.');
        }

        if (
          selectedConversationRef.current &&
          selectedConversationRef.current.id !== targetConversation.id
        ) {
          await leaveConversationRoom(selectedConversationRef.current.id);
        }

        const detail = await joinConversationRoom(targetConversation.id, {
          messageLimit: 50,
        });

        setSelectedConversation(detail.conversation);
        setConversations(current =>
          upsertConversationSummary(current, detail.conversation),
        );
        upsertConversationUnread(
          detail.conversation.id,
          detail.conversation.unreadCount,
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
    [
      conversations,
      routeParticipantDisplayName,
      upsertConversationUnread,
      users,
    ],
  );

  useEffect(() => {
    const routeTargetKey = routeConversationId
      ? `conversation:${routeConversationId}`
      : routeParticipantUserId
      ? `participant:${routeParticipantUserId}`
      : '';

    if (!routeTargetKey || !currentUserId || conversationLoading) {
      return;
    }

    if (selectedConversationRef.current) {
      const selectedConversationId = selectedConversationRef.current.id || '';
      const selectedParticipantId =
        selectedConversationRef.current.otherParticipant?.id || '';

      if (
        (routeConversationId &&
          selectedConversationId === routeConversationId) ||
        (!routeConversationId &&
          routeParticipantUserId &&
          selectedParticipantId === routeParticipantUserId)
      ) {
        return;
      }
    }

    if (openedRouteTargetRef.current === routeTargetKey) {
      return;
    }

    openConversation({
      conversationId: routeConversationId || undefined,
      participantUserId: routeConversationId
        ? undefined
        : routeParticipantUserId || undefined,
      participantDisplayName: routeConversationId
        ? undefined
        : routeParticipantDisplayName || undefined,
    })
      .then(() => {
        openedRouteTargetRef.current = routeTargetKey;
      })
      .catch(() => {
        openedRouteTargetRef.current = '';
      });
  }, [
    conversationLoading,
    currentUserId,
    openConversation,
    routeConversationId,
    routeParticipantDisplayName,
    routeParticipantUserId,
  ]);

  const handleBackFromConversation = useCallback(() => {
    if (selectedConversationRef.current) {
      leaveConversationRoom(selectedConversationRef.current.id).catch(() => {});
    }

    setTypingUserName(null);
    typingStateRef.current = false;
    lastReadAtRef.current = null;
    setMessages([]);
    setSelectedConversation(null);
  }, []);

  const handleOpenParticipantProfile = useCallback(() => {
    if (!selectedConversation?.otherParticipant) {
      return;
    }

    const participant = selectedConversation.otherParticipant;
    navigation.navigate('UserProfile', {
      userId: participant.id,
      firebaseUid: participant.firebaseUid,
      displayName: participant.displayName || participant.email,
    });
  }, [navigation, selectedConversation]);

  const handleTypingChange = useCallback((isTyping: boolean) => {
    if (!selectedConversationRef.current) {
      return;
    }

    if (isPendingConversation(selectedConversationRef.current)) {
      return;
    }

    if (typingStateRef.current === isTyping) {
      return;
    }

    typingStateRef.current = isTyping;

    emitTypingState(selectedConversationRef.current.id, isTyping).catch(
      () => {},
    );
  }, []);

  const handleSendMessage = useCallback(
    async (payload: {
      text: string;
      attachments: ChatAttachment[];
      type: 'text' | 'media' | 'image' | 'emoji' | 'shared_content';
    }) => {
      if (!selectedConversationRef.current || !currentUserIdRef.current) {
        return;
      }

      const activeConversation = selectedConversationRef.current;
      const pendingConversation = isPendingConversation(activeConversation);
      const participantUserId =
        activeConversation.participantUserId ||
        activeConversation.otherParticipant?.id ||
        '';

      if (pendingConversation && !participantUserId) {
        throw new Error('Unable to resolve the chat recipient.');
      }

      const clientMessageId = `client-${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 10)}`;
      optimisticMessageIdByClientIdRef.current[clientMessageId] =
        clientMessageId;
      const optimisticMessage = createTempMessage(
        activeConversation.id || `pending-${participantUserId}`,
        currentUserIdRef.current,
        clientMessageId,
        payload,
      );

      setSending(true);
      setMessages(current => upsertMessage(current, optimisticMessage));
      setSelectedConversation(current =>
        current
          ? buildOptimisticConversation(current, optimisticMessage)
          : current,
      );

      if (!pendingConversation) {
        setConversations(current =>
          upsertConversationSummary(
            current,
            buildOptimisticConversation(activeConversation, optimisticMessage),
          ),
        );
        upsertConversationUnread(activeConversation.id, 0);
      }

      try {
        const realtimePayload = await sendRealtimeMessage({
          conversationId: pendingConversation
            ? undefined
            : activeConversation.id,
          participantUserId: pendingConversation
            ? participantUserId
            : undefined,
          clientMessageId,
          text: payload.text,
          attachments: payload.attachments,
          type: payload.type,
        });

        const confirmedMessage: ChatMessage = {
          ...realtimePayload.message,
          clientMessageId:
            realtimePayload.meta?.clientMessageId ||
            optimisticMessage.clientMessageId,
        };

        setSelectedConversation(realtimePayload.conversation);
        setConversations(current =>
          upsertConversationSummary(current, realtimePayload.conversation),
        );
        setUsers(current =>
          participantUserId
            ? current.map(user =>
                user.id === participantUserId
                  ? {
                      ...user,
                      existingConversationId: realtimePayload.conversation.id,
                    }
                  : user,
              )
            : current,
        );
        upsertConversationUnread(
          realtimePayload.conversation.id,
          realtimePayload.conversation.unreadCount,
        );
        setMessages(current =>
          applyConversationReceipts(
            replaceMessage(current, optimisticMessage.id, confirmedMessage),
            realtimePayload.conversation,
            currentUserIdRef.current,
          ),
        );

        if (pendingConversation) {
          try {
            const detail = await joinConversationRoom(
              realtimePayload.conversation.id,
              {
                messageLimit: 50,
              },
            );

            setSelectedConversation(detail.conversation);
            lastReadAtRef.current =
              detail.readState?.lastReadAt || new Date().toISOString();
            setMessages(
              applyConversationReceipts(
                detail.messages.items,
                detail.conversation,
                currentUserIdRef.current,
              ),
            );
          } catch {
            // Best effort room join after the first successful message.
          }
        }

        delete optimisticMessageIdByClientIdRef.current[clientMessageId];
        return;
      } catch (realtimeError) {
        if (pendingConversation) {
          setMessages(current =>
            current.map(message =>
              message.id === optimisticMessage.id
                ? { ...message, deliveryStatus: 'failed' }
                : message,
            ),
          );

          if (isMessagingBlockedError(realtimeError)) {
            setSelectedConversation(current =>
              current
                ? {
                    ...current,
                    messagingBlocked: true,
                    messagingBlockedReason: current.messagingBlockedReason || null,
                  }
                : current,
            );
          }
          throw realtimeError;
        }

        try {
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
              textPreview:
                response.message.text ||
                (response.message.type === 'image' ? 'Photo' : 'Media message'),
              createdAt: response.message.createdAt,
            },
            updatedAt: response.message.updatedAt,
          };

          setSelectedConversation(nextConversation);
          setConversations(current =>
            upsertConversationSummary(current, nextConversation),
          );
          upsertConversationUnread(
            nextConversation.id,
            nextConversation.unreadCount,
          );
          setMessages(current =>
            replaceMessage(current, optimisticMessage.id, {
              ...response.message,
              clientMessageId,
              deliveryStatus: response.message.seenAt ? 'seen' : 'sent',
            }),
          );
          delete optimisticMessageIdByClientIdRef.current[clientMessageId];
          return;
        } catch (fallbackError) {
          setMessages(current =>
            current.map(message =>
              message.id === optimisticMessage.id
                ? { ...message, deliveryStatus: 'failed' }
                : message,
            ),
          );

          if (
            isMessagingBlockedError(realtimeError) ||
            isMessagingBlockedError(fallbackError)
          ) {
            setSelectedConversation(current =>
              current
                ? {
                    ...current,
                    messagingBlocked: true,
                    messagingBlockedReason: current.messagingBlockedReason || null,
                  }
                : current,
            );
            setConversations(current =>
              sortConversations(
                current.map(conversation =>
                  conversation.id === activeConversation.id
                    ? {
                        ...conversation,
                        messagingBlocked: true,
                        messagingBlockedReason:
                          conversation.messagingBlockedReason || null,
                      }
                    : conversation,
                ),
              ),
            );
          }
          throw realtimeError;
        }
      } finally {
        setSending(false);
      }
    },
    [upsertConversationUnread],
  );

  const handleDeleteMessages = useCallback(
    async (params: { messageIds: string[]; scope: 'self' | 'everyone' }) => {
      if (!selectedConversationRef.current) {
        return;
      }

      const result = await deleteConversationMessages(
        selectedConversationRef.current.id,
        params,
      );
      const replacementMap = new Map(
        result.messages.map(message => [message.id, message]),
      );

      setMessages(current => {
        if (params.scope === 'self') {
          const deletedIds = new Set(result.messageIds);
          return current.filter(item => !deletedIds.has(item.id));
        }

        return current.map(item => replacementMap.get(item.id) || item);
      });

      await syncSelectedConversationState(selectedConversationRef.current.id, {
        silent: true,
      });
    },
    [syncSelectedConversationState],
  );

  const handleClearConversation = useCallback(async () => {
    if (!selectedConversationRef.current) {
      return;
    }

    await clearConversation(selectedConversationRef.current.id);
    await syncSelectedConversationState(selectedConversationRef.current.id, {
      silent: true,
    });
  }, [syncSelectedConversationState]);

  const handleDeleteConversation = useCallback(
    async (conversationId: string) => {
      await deleteConversation(conversationId);

      if (selectedConversationRef.current?.id === conversationId) {
        setMessages([]);
        setSelectedConversation(null);
      }

      await refreshChatDirectory({ silent: true });
    },
    [refreshChatDirectory],
  );

  const handlePressSharedContent = useCallback(
    (
      content: import('../../services/chatmessaging/chatApi').SharedContentPayload,
    ) => {
      if (content.contentType === 'profile') {
        const targetUserId = content.userId || content.authorId;

        if (!targetUserId) {
          return;
        }

        if (targetUserId === currentUserIdRef.current) {
          navigation.navigate('Profile');
          return;
        }

        navigation.navigate('UserProfile', {
          userId: targetUserId,
          displayName: content.name || content.authorName || content.username,
          username: content.username,
        });
        return;
      }

      if (content.contentType === 'reel') {
        navigation.navigate('MainTabs', {
          screen: 'Reels',
          params: { focusReelId: content.postId },
        });
      } else {
        navigation.navigate('MainTabs', {
          screen: 'Home',
          params: { sharedPostId: content.postId },
        });
      }
    },
    [navigation],
  );

  const handleConversationStateUpdate = useCallback(
    (
      conversationId: string,
      updates: Partial<
        Pick<ChatConversationSummary, 'isPinned' | 'isMutedMessages'>
      >,
    ) => {
      if (!conversationId) {
        return;
      }

      setConversations(current =>
        sortConversations(
          current.map(conversation =>
            conversation.id === conversationId
              ? { ...conversation, ...updates }
              : conversation,
          ),
        ),
      );
      setSelectedConversation(current =>
        current?.id === conversationId ? { ...current, ...updates } : current,
      );

      if (updates.isMutedMessages !== undefined) {
        upsertConversationPreferences(conversationId, {
          isMutedMessages: updates.isMutedMessages,
        });
      }
    },
    [upsertConversationPreferences],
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
          onUpdateConversationState={handleConversationStateUpdate}
          onDeleteConversation={handleDeleteConversation}
        />
      );
    }

    return (
      <ChatConversationScreen
        conversation={selectedConversation}
        conversations={conversations}
        messages={messages}
        currentUserId={currentUserId}
        loading={conversationLoading}
        sending={sending}
        typingUserName={typingUserName}
        onBack={handleBackFromConversation}
        onPressProfile={handleOpenParticipantProfile}
        onSwitchConversation={conversationId =>
          openConversation({ conversationId })
        }
        onTypingChange={handleTypingChange}
        onSendMessage={handleSendMessage}
        onDeleteMessages={handleDeleteMessages}
        onClearConversation={handleClearConversation}
        onPressSharedContent={handlePressSharedContent}
      />
    );
  }, [
    conversations,
    conversationLoading,
    currentUserId,
    directoryLoading,
    handleBackFromConversation,
    handleClearConversation,
    handleDeleteConversation,
    handleDeleteMessages,
    handleConversationStateUpdate,
    handleSendMessage,
    handleTypingChange,
    handlePressSharedContent,
    handleOpenParticipantProfile,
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
