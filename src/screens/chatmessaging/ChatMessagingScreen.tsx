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
  joinConversationRoom,
  leaveConversationRoom,
  sendRealtimeMessage,
  type RealtimeMessagePayload,
  type TypingPayload,
} from '../../services/chatmessaging/chatSocket';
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
  const next = items.filter(item => item.id !== message.id);
  next.push(message);

  return next.sort(
    (left, right) =>
      new Date(left.createdAt).getTime() - new Date(right.createdAt).getTime(),
  );
};

const ChatMessagingScreen = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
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
  const socketRef = useRef<Socket | null>(null);
  const selectedConversationRef = useRef<ChatConversationSummary | null>(null);
  const currentUserIdRef = useRef('');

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

      setConversations(sortConversations(conversationResponse.items));
      setUsers(directoryUsers);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Unable to refresh chats right now.';
      Alert.alert('Chat unavailable', message);
    } finally {
      setDirectoryLoading(false);
    }
  }, []);

  const applyRealtimePayload = useCallback((payload: RealtimeMessagePayload) => {
    setConversations(current =>
      upsertConversationSummary(current, payload.conversation),
    );

    if (selectedConversationRef.current?.id !== payload.conversationId) {
      return;
    }

    setSelectedConversation(payload.conversation);
    setMessages(current => upsertMessage(current, payload.message));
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

        socket.on('chat:message:new', applyRealtimePayload);
        socket.on('chat:message:sent', applyRealtimePayload);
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
  }, [applyRealtimePayload, refreshChatDirectory]);

  const openConversation = useCallback(
    async (params: {conversationId?: string; participantUserId?: string}) => {
      setConversationLoading(true);
      setTypingUserName(null);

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
        setMessages(detail.messages.items);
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
    setMessages([]);
    setSelectedConversation(null);
  }, []);

  const handleTypingChange = useCallback((isTyping: boolean) => {
    if (!selectedConversationRef.current || !socketRef.current?.connected) {
      return;
    }

    emitTypingState(
      socketRef.current,
      selectedConversationRef.current.id,
      isTyping,
    );
  }, []);

  const handleSendMessage = useCallback(
    async (payload: {text: string; attachments: ChatAttachment[]}) => {
      if (!selectedConversationRef.current) {
        return;
      }

      setSending(true);

      try {
        if (socketRef.current?.connected) {
          await sendRealtimeMessage(socketRef.current, {
            conversationId: selectedConversationRef.current.id,
            text: payload.text,
            attachments: payload.attachments,
            type: payload.attachments.length > 0 ? 'media' : 'text',
          });
        } else {
          const response = await sendChatMessage(selectedConversationRef.current.id, {
            text: payload.text,
            attachments: payload.attachments,
            type: payload.attachments.length > 0 ? 'media' : 'text',
          });

          setMessages(current => upsertMessage(current, response.message));
          setConversations(current => {
            const activeConversation = selectedConversationRef.current;
            if (!activeConversation) {
              return current;
            }

            return upsertConversationSummary(current, {
              ...activeConversation,
              lastMessage: {
                messageId: response.message.id,
                sessionId: response.session.id,
                senderId: response.message.senderId,
                type: response.message.type,
                textPreview: response.message.text,
                createdAt: response.message.createdAt,
              },
              updatedAt: response.message.updatedAt,
            });
          });
        }
      } catch (error) {
        const message =
          error instanceof Error ? error.message : 'Unable to send your message.';
        Alert.alert('Send failed', message);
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
