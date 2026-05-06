import React, {useCallback, useEffect, useRef, useState} from 'react';
import auth, {FirebaseAuthTypes} from '@react-native-firebase/auth';
import {ActivityIndicator, StyleSheet, View} from 'react-native';
import {type Socket} from 'socket.io-client';
import ChatConversationScreen from './src/screens/chatmessaging/ChatConversationScreen';
import ChatListScreen from './src/screens/chatmessaging/ChatListScreen';
import AuthHomeScreen from './src/screens/Auth_Screens/AuthHomeScreen';
import SignInScreen from './src/screens/Auth_Screens/SignInScreen';
import SignUpScreen from './src/screens/Auth_Screens/SignUpScreen';
import {
  type BackendUser,
  syncUserWithBackend,
  syncUserWithBackendAndFcmToken,
  syncUserWithBackendAndProfile,
  updateBackendFcmToken,
} from './src/services/backendAuth';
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
} from './src/services/chatmessaging/chatApi';
import {
  connectChatSocket,
  emitTypingState,
  joinConversationRoom,
  leaveConversationRoom,
  sendRealtimeMessage,
  type RealtimeMessagePayload,
  type TypingPayload,
} from './src/services/chatmessaging/chatSocket';
import {configureGoogleSignIn} from './src/config/firebase';
import {getFcmToken, subscribeToFcmTokenRefresh} from './src/services/fcmToken';
import {
  resetPassword,
  signInWithEmail,
  signInWithGoogle,
  signOutUser,
  signUpWithEmail,
} from './src/services/firebaseAuth';
import {colors} from './src/theme';

const sortConversations = (items: ChatConversationSummary[]) =>
  [...items].sort((left, right) => {
    const leftDate = left.lastMessage?.createdAt || left.updatedAt;
    const rightDate = right.lastMessage?.createdAt || right.updatedAt;
    return new Date(rightDate).getTime() - new Date(leftDate).getTime();
  });

const upsertConversation = (
  current: ChatConversationSummary[],
  nextConversation: ChatConversationSummary,
) => {
  const existingIndex = current.findIndex(item => item.id === nextConversation.id);

  if (existingIndex === -1) {
    return sortConversations([nextConversation, ...current]);
  }

  const updated = [...current];
  updated[existingIndex] = nextConversation;
  return sortConversations(updated);
};

const upsertMessage = (current: ChatMessage[], nextMessage: ChatMessage) => {
  if (current.some(item => item.id === nextMessage.id)) {
    return current;
  }

  return [...current, nextMessage].sort(
    (left, right) =>
      new Date(left.createdAt).getTime() - new Date(right.createdAt).getTime(),
  );
};

const App = () => {
  const [booting, setBooting] = useState(true);
  const [activeScreen, setActiveScreen] = useState<'signIn' | 'signUp'>('signIn');
  const [authenticatedScreen, setAuthenticatedScreen] = useState<'home' | 'chatList' | 'chatThread'>(
    'home',
  );
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [backendUser, setBackendUser] = useState<BackendUser | null>(null);
  const [chatUsers, setChatUsers] = useState<ChatDirectoryUser[]>([]);
  const [chatConversations, setChatConversations] = useState<ChatConversationSummary[]>([]);
  const [selectedConversation, setSelectedConversation] =
    useState<ChatConversationSummary | null>(null);
  const [selectedMessages, setSelectedMessages] = useState<ChatMessage[]>([]);
  const [chatListLoading, setChatListLoading] = useState(false);
  const [chatThreadLoading, setChatThreadLoading] = useState(false);
  const [chatSending, setChatSending] = useState(false);
  const [typingUserName, setTypingUserName] = useState<string | null>(null);
  const [fcmToken, setFcmToken] = useState('');
  const [user, setUser] = useState<FirebaseAuthTypes.User | null>(null);
  const socketRef = useRef<Socket | null>(null);
  const selectedConversationRef = useRef<ChatConversationSummary | null>(null);

  useEffect(() => {
    selectedConversationRef.current = selectedConversation;
  }, [selectedConversation]);

  const syncCurrentUserToBackend = useCallback(
    async (nextUser: FirebaseAuthTypes.User | null) => {
      if (!nextUser) {
        setBackendUser(null);
        return null;
      }

      const token = await nextUser.getIdToken(true);
      const syncedUser = fcmToken
        ? await syncUserWithBackendAndFcmToken(token, fcmToken)
        : await syncUserWithBackend(token);

      setBackendUser(syncedUser);
      return syncedUser;
    },
    [fcmToken],
  );

  const refreshChatDirectory = useCallback(async () => {
    if (!backendUser) {
      return;
    }

    setChatListLoading(true);
    try {
      const [conversationResult, users] = await Promise.all([
        fetchConversations(),
        fetchChatUsers(),
      ]);

      setChatConversations(sortConversations(conversationResult.items));
      setChatUsers(users);
    } catch (error) {
      setAuthNotice(error instanceof Error ? error.message : 'Failed to load chat users.');
    } finally {
      setChatListLoading(false);
    }
  }, [backendUser]);

  const handleRealtimePayload = useCallback((payload: RealtimeMessagePayload) => {
    setChatConversations(current => upsertConversation(current, payload.conversation));
    setChatUsers(current =>
      current.map(item =>
        item.id === payload.conversation.otherParticipant.id
          ? {...item, existingConversationId: payload.conversation.id}
          : item,
      ),
    );

    if (selectedConversationRef.current?.id === payload.conversationId) {
      setSelectedConversation(payload.conversation);
      setSelectedMessages(current => upsertMessage(current, payload.message));
      setTypingUserName(null);
    }
  }, []);

  useEffect(() => {
    configureGoogleSignIn();

    const unsubscribe = auth().onAuthStateChanged(nextUser => {
      setUser(nextUser);
    });

    return unsubscribe;
  }, []);

  useEffect(() => {
    let active = true;

    const loadFcmToken = async () => {
      try {
        const token = await getFcmToken();
        if (active) {
          setFcmToken(token);
        }
      } catch (error) {
        if (active) {
          setAuthNotice(
            error instanceof Error
              ? error.message
              : 'Failed to prepare notifications for this device.',
          );
        }
      }
    };

    loadFcmToken();
    const unsubscribe = subscribeToFcmTokenRefresh(token => {
      setFcmToken(token);
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    const syncAuthenticatedUser = async () => {
      if (!user) {
        setBackendUser(null);
        setBooting(false);
        return;
      }

      try {
        const syncedUser = await syncCurrentUserToBackend(user);
        if (cancelled) {
          return;
        }

        setBackendUser(syncedUser);
      } catch (error) {
        if (!cancelled) {
          setAuthNotice(
            error instanceof Error
              ? error.message
              : 'Signed in, but failed to sync your account with the backend.',
          );
        }
      } finally {
        if (!cancelled) {
          setBooting(false);
        }
      }
    };

    syncAuthenticatedUser();

    return () => {
      cancelled = true;
    };
  }, [fcmToken, user, syncCurrentUserToBackend]);

  useEffect(() => {
    if (!user || !backendUser) {
      socketRef.current?.disconnect();
      socketRef.current = null;
      return;
    }

    let mounted = true;
    let nextSocket: Socket | null = null;

    const connect = async () => {
      const token = await user.getIdToken();
      nextSocket = connectChatSocket(token);
      socketRef.current = nextSocket;

      nextSocket.on('chat:message:new', (payload: RealtimeMessagePayload) => {
        if (mounted) {
          handleRealtimePayload(payload);
        }
      });

      nextSocket.on('chat:message:sent', (payload: RealtimeMessagePayload) => {
        if (mounted) {
          handleRealtimePayload(payload);
        }
      });

      nextSocket.on('connect', () => {
        if (selectedConversationRef.current) {
          joinConversationRoom(nextSocket as Socket, selectedConversationRef.current.id).catch(() => {
            // Reconnection fallback is best effort here.
          });
        }
      });

      nextSocket.on('chat:typing', (payload: TypingPayload) => {
        if (!mounted || selectedConversationRef.current?.id !== payload.conversationId) {
          return;
        }

        if (payload.user.id === backendUser.id) {
          return;
        }

        setTypingUserName(payload.isTyping ? payload.user.displayName || payload.user.email : null);
      });
    };

    connect().catch(error => {
      setAuthNotice(error instanceof Error ? error.message : 'Realtime chat failed to connect.');
    });

    return () => {
      mounted = false;
      nextSocket?.disconnect();
      if (socketRef.current === nextSocket) {
        socketRef.current = null;
      }
    };
  }, [backendUser, handleRealtimePayload, user]);

  const loadConversationThread = useCallback(async (conversationId: string) => {
    setChatThreadLoading(true);
    try {
      let detail;
      const socket = socketRef.current;

      if (socket?.connected) {
        detail = await joinConversationRoom(socket, conversationId);
      } else {
        detail = await fetchConversationDetail(conversationId);
      }

      setSelectedConversation(detail.conversation);
      setSelectedMessages(detail.messages.items);
      setTypingUserName(null);
      setChatConversations(current => upsertConversation(current, detail.conversation));
      setAuthenticatedScreen('chatThread');
    } catch (error) {
      setAuthNotice(error instanceof Error ? error.message : 'Failed to open the conversation.');
      setAuthenticatedScreen('chatList');
    } finally {
      setChatThreadLoading(false);
    }
  }, []);

  const handleOpenConversation = useCallback(
    async ({
      conversationId,
      participantUserId,
    }: {
      conversationId?: string;
      participantUserId?: string;
    }) => {
      try {
        let nextConversationId = conversationId;

        if (!nextConversationId && participantUserId) {
          const conversation = await ensureConversation(participantUserId);
          nextConversationId = conversation.id;
          setChatConversations(current => upsertConversation(current, conversation));
          setChatUsers(current =>
            current.map(item =>
              item.id === participantUserId
                ? {...item, existingConversationId: conversation.id}
                : item,
            ),
          );
        }

        if (!nextConversationId) {
          throw new Error('No conversation is available for this selection.');
        }

        await loadConversationThread(nextConversationId);
      } catch (error) {
        setAuthNotice(
          error instanceof Error ? error.message : 'Failed to prepare the conversation.',
        );
      }
    },
    [loadConversationThread],
  );

  const handleSendConversationMessage = useCallback(
    async ({text, attachments}: {text: string; attachments: ChatAttachment[]}) => {
      if (!selectedConversation) {
        return;
      }

      setChatSending(true);
      try {
        const payload = {
          conversationId: selectedConversation.id,
          text,
          attachments,
          type: attachments.length > 0 ? ('media' as const) : ('text' as const),
        };
        const socket = socketRef.current;

        if (socket?.connected) {
          await sendRealtimeMessage(socket, payload);
        } else {
          await sendChatMessage(selectedConversation.id, payload);
          const detail = await fetchConversationDetail(selectedConversation.id);
          setSelectedConversation(detail.conversation);
          setSelectedMessages(detail.messages.items);
          setChatConversations(current => upsertConversation(current, detail.conversation));
        }
      } catch (error) {
        setAuthNotice(error instanceof Error ? error.message : 'Failed to send the message.');
      } finally {
        setChatSending(false);
      }
    },
    [selectedConversation],
  );

  const handleTypingChange = useCallback(
    (isTyping: boolean) => {
      if (!selectedConversationRef.current || !socketRef.current?.connected) {
        return;
      }

      emitTypingState(socketRef.current, selectedConversationRef.current.id, isTyping);
    },
    [],
  );

  const handleEmailSignUp = async (displayName: string, email: string, password: string) => {
    await signUpWithEmail(email, password, displayName);

    const currentUser = auth().currentUser;
    if (currentUser) {
      const token = await currentUser.getIdToken(true);
      const syncedUser = await syncUserWithBackendAndProfile(token, {
        displayName: displayName.trim(),
        fcmToken: fcmToken || undefined,
      });
      setBackendUser(syncedUser);
    } else {
      await syncCurrentUserToBackend(currentUser);
    }

    setAuthNotice('Account created successfully.');
  };

  const handleEmailSignIn = async (email: string, password: string) => {
    await signInWithEmail(email, password);
    await syncCurrentUserToBackend(auth().currentUser);
  };

  const handleGoogleAuth = async () => {
    await signInWithGoogle();
    await syncCurrentUserToBackend(auth().currentUser);
  };

  const handleSignOut = async () => {
    const currentUser = auth().currentUser;

    if (currentUser) {
      try {
        const token = await currentUser.getIdToken();
        await updateBackendFcmToken(token, '');
      } catch {
        // Best effort cleanup so stale tokens are less likely to remain attached.
      }
    }

    socketRef.current?.disconnect();
    socketRef.current = null;
    await signOutUser();
    setAuthenticatedScreen('home');
    setSelectedConversation(null);
    setSelectedMessages([]);
    setChatConversations([]);
    setChatUsers([]);
    setTypingUserName(null);
    setAuthNotice(null);
  };

  const handleOpenChatList = async () => {
    setAuthenticatedScreen('chatList');
    await refreshChatDirectory();
  };

  const handleBackFromConversation = () => {
    if (selectedConversationRef.current && socketRef.current?.connected) {
      leaveConversationRoom(socketRef.current, selectedConversationRef.current.id);
    }

    handleTypingChange(false);
    setTypingUserName(null);
    setSelectedConversation(null);
    setSelectedMessages([]);
    setAuthenticatedScreen('chatList');
  };

  if (booting) {
    return (
      <View style={styles.loadingScreen}>
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    );
  }

  if (user && backendUser) {
    if (authenticatedScreen === 'chatThread' && selectedConversation) {
      return (
        <ChatConversationScreen
          conversation={selectedConversation}
          currentUserId={backendUser.id}
          loading={chatThreadLoading}
          messages={selectedMessages}
          onBack={handleBackFromConversation}
          onSendMessage={handleSendConversationMessage}
          onTypingChange={handleTypingChange}
          sending={chatSending}
          typingUserName={typingUserName}
        />
      );
    }

    if (authenticatedScreen === 'chatList') {
      return (
        <ChatListScreen
          conversations={chatConversations}
          users={chatUsers}
          loading={chatListLoading}
          onBack={() => setAuthenticatedScreen('home')}
          onRefresh={refreshChatDirectory}
          onOpenConversation={handleOpenConversation}
        />
      );
    }

    return (
      <AuthHomeScreen
        backendUser={backendUser}
        onOpenChat={handleOpenChatList}
        user={user}
        onSignOut={handleSignOut}
        successMessage={authNotice}
        onDismissSuccessMessage={() => setAuthNotice(null)}
      />
    );
  }

  if (activeScreen === 'signUp') {
    return (
      <SignUpScreen
        onEmailSignUp={handleEmailSignUp}
        onGoogleSignUp={handleGoogleAuth}
        onOpenSignIn={() => setActiveScreen('signIn')}
      />
    );
  }

  return (
    <SignInScreen
      onEmailSignIn={handleEmailSignIn}
      onGoogleSignIn={handleGoogleAuth}
      onForgotPassword={resetPassword}
      onOpenSignUp={() => setActiveScreen('signUp')}
    />
  );
};

const styles = StyleSheet.create({
  loadingScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
});

export default App;
