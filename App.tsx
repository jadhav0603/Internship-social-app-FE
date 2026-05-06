import React, {useCallback, useEffect, useState} from 'react';
import auth, {FirebaseAuthTypes} from '@react-native-firebase/auth';
import {ActivityIndicator, StyleSheet, View} from 'react-native';
import {type ChatThread, createMockChatThreads} from './src/data/chatmessaging/chatData';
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

const App = () => {
  const [booting, setBooting] = useState(true);
  const [activeScreen, setActiveScreen] = useState<'signIn' | 'signUp'>('signIn');
  const [authenticatedScreen, setAuthenticatedScreen] = useState<'home' | 'chatList' | 'chatThread'>(
    'home',
  );
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [backendUser, setBackendUser] = useState<BackendUser | null>(null);
  const [chatThreads, setChatThreads] = useState<ChatThread[]>([]);
  const [selectedChat, setSelectedChat] = useState<ChatThread | null>(null);
  const [fcmToken, setFcmToken] = useState('');
  const [user, setUser] = useState<FirebaseAuthTypes.User | null>(null);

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
  }, [fcmToken, user]);

  useEffect(() => {
    if (!user) {
      setAuthenticatedScreen('home');
      setSelectedChat(null);
      setChatThreads([]);
      return;
    }

    setChatThreads(createMockChatThreads(backendUser));
  }, [backendUser, user]);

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

    await signOutUser();
    setAuthenticatedScreen('home');
    setSelectedChat(null);
    setAuthNotice(null);
  };

  if (booting) {
    return (
      <View style={styles.loadingScreen}>
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    );
  }

  if (user) {
    if (authenticatedScreen === 'chatThread' && selectedChat) {
      return (
        <ChatConversationScreen
          chat={selectedChat}
          onBack={() => setAuthenticatedScreen('chatList')}
        />
      );
    }

    if (authenticatedScreen === 'chatList') {
      return (
        <ChatListScreen
          chats={chatThreads}
          onBack={() => setAuthenticatedScreen('home')}
          onOpenChat={chat => {
            setSelectedChat(chat);
            setAuthenticatedScreen('chatThread');
          }}
        />
      );
    }

    return (
      <AuthHomeScreen
        backendUser={backendUser}
        onOpenChat={() => setAuthenticatedScreen('chatList')}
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
