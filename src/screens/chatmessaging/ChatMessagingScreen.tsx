import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import auth from '@react-native-firebase/auth';
import {type RouteProp, useNavigation, useRoute} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {Alert} from 'react-native';
import {RootStackParamList} from '../../navigation/RootNavigator';
import {getBackendUserProfile} from '../../services/backendAuth';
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
import {CHAT_SOCKET_EVENTS} from '../../services/chatmessaging/socketEvents';
import {useChatStore} from '../../store/chatStore';
import ChatConversationScreen from './ChatConversationScreen';
import ChatListScreen from './ChatListScreen';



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
    type: 'text' | 'media' | 'image' | 'emoji';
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

const ChatMessagingScreen = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'Messenger'>>();
  const routeParticipantUserId = route.params?.participantUserId?.trim() || '';
  const {hydrateUnread, upsertConversationUnread} = useChatStore();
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
  const selectedConversationRef = useRef<ChatConversationSummary | null>(null);
  const currentUserIdRef = useRef('');
  const typingStateRef = useRef(false);
  const lastReadAtRef = useRef<string | null>(null);
  const optimisticMessageIdByClientIdRef = useRef<Record<string, string>>({});
  const lastReconnectSyncAtRef = useRef<string | null>(null);
  const openedParticipantUserIdRef = useRef('');

  useEffect(() => {
    selectedConversationRef.current = selectedConversation;
  }, [selectedConversation]);

  useEffect(() => {
    currentUserIdRef.current = currentUserId;
  }, [currentUserId]);

  useEffect(() => {
    if (!routeParticipantUserId) {
      openedParticipantUserIdRef.current = '';
      return;
    }

    if (openedParticipantUserIdRef.current && openedParticipantUserIdRef.current !== routeParticipantUserId) {
      openedParticipantUserIdRef.current = '';
    }
  }, [routeParticipantUserId]);

  const refreshChatDirectory = useCallback(async (options?: {silent?: boolean}) => {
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
  }, [hydrateUnread]);

  const applyRealtimePayload = useCallback((payload: RealtimeMessagePayload) => {
    const messageWithClientId: ChatMessage = {
      ...payload.message,
      clientMessageId: payload.meta?.clientMessageId || payload.message.clientMessageId || null,
    };

    setConversations(current => {
      const updated = upsertConversationSummary(current, payload.conversation);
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
  }, [hydrateUnread]);

  const syncSelectedConversationState = useCallback(
    async (conversationId: string, options?: {silent?: boolean}) => {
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
        await refreshChatDirectory({silent: true});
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
          payload.isTyping ? payload.user.displayName || payload.user.email : null,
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

      const syncKey = `${event.socketId}:${event.recovered ? 'recovered' : 'fresh'}`;
      if (lastReconnectSyncAtRef.current === syncKey) {
        return;
      }

      lastReconnectSyncAtRef.current = syncKey;
      refreshChatDirectory({silent: true}).catch(() => {});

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
        leaveConversationRoom(selectedConversationRef.current.id).catch(() => {});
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
    if (!selectedConversation?.id) {
      return;
    }

    syncSelectedConversationState(selectedConversation.id, {silent: true}).catch(() => {});
  }, [selectedConversation?.id, syncSelectedConversationState]);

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
          upsertConversationUnread(
            targetConversation.id,
            targetConversation.unreadCount,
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
    [conversations, upsertConversationUnread],
  );

  useEffect(() => {
    if (!routeParticipantUserId || !currentUserId || conversationLoading) {
      return;
    }

    if (selectedConversationRef.current) {
      return;
    }

    if (openedParticipantUserIdRef.current === routeParticipantUserId) {
      return;
    }

    openedParticipantUserIdRef.current = routeParticipantUserId;
    openConversation({participantUserId: routeParticipantUserId}).catch(() => {});
  }, [conversationLoading, currentUserId, openConversation, routeParticipantUserId]);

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

    if (typingStateRef.current === isTyping) {
      return;
    }

    typingStateRef.current = isTyping;

    emitTypingState(selectedConversationRef.current.id, isTyping).catch(() => {});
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
      const clientMessageId = `client-${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 10)}`;
      optimisticMessageIdByClientIdRef.current[clientMessageId] = clientMessageId;
      const optimisticMessage = createTempMessage(
        activeConversation.id,
        currentUserIdRef.current,
        clientMessageId,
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
      upsertConversationUnread(activeConversation.id, 0);

      try {
        const realtimePayload = await sendRealtimeMessage({
          conversationId: activeConversation.id,
          clientMessageId,
          text: payload.text,
          attachments: payload.attachments,
          type: payload.type,
        });

        const confirmedMessage: ChatMessage = {
          ...realtimePayload.message,
          clientMessageId:
            realtimePayload.meta?.clientMessageId || optimisticMessage.clientMessageId,
        };

        setSelectedConversation(realtimePayload.conversation);
        setConversations(current =>
          upsertConversationSummary(current, realtimePayload.conversation),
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
        delete optimisticMessageIdByClientIdRef.current[clientMessageId];
        return;
      } catch (realtimeError) {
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
        } catch {
          setMessages(current =>
            current.map(message =>
              message.id === optimisticMessage.id
                ? {...message, deliveryStatus: 'failed'}
                : message,
            ),
          );
          throw realtimeError;
        }
      } finally {
        setSending(false);
      }
    },
    [upsertConversationUnread],
  );

  const handleDeleteMessages = useCallback(
    async (params: {messageIds: string[]; scope: 'self' | 'everyone'}) => {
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

      await refreshChatDirectory({silent: true});
    },
    [refreshChatDirectory],
  );

  const handlePressSharedContent = useCallback(
    (content: import('../../services/chatmessaging/chatApi').SharedContentPayload) => {
      if (content.contentType === 'reel') {
        navigation.navigate('MainTabs', {
          screen: 'Reels',
          params: {focusReelId: content.postId},
        });
      } else {
        navigation.navigate('MainTabs', {
          screen: 'Home',
          params: {sharedPostId: content.postId},
        });
      }
    },
    [navigation],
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
          onDeleteConversation={handleDeleteConversation}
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
        onPressProfile={handleOpenParticipantProfile}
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
