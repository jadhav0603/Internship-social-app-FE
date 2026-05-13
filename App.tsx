import React, {useCallback, useEffect, useRef, useState} from 'react';
import auth, {FirebaseAuthTypes} from '@react-native-firebase/auth';
import messaging from '@react-native-firebase/messaging';
import {ActivityIndicator, Alert, AppState, StatusBar, StyleSheet, View} from 'react-native';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {RootNavigator} from './src/navigation/RootNavigator';
import SignInScreen from './src/screens/Auth_Screens/SignInScreen';
import SignUpScreen from './src/screens/Auth_Screens/SignUpScreen';
import {
  syncUserWithBackend,
  syncUserWithBackendAndProfile,
  updateBackendFcmToken,
} from './src/services/backendAuth';
import {configureGoogleSignIn} from './src/config/firebase';
import {getFcmToken, subscribeToFcmTokenRefresh} from './src/services/fcmToken';
import {
  resendEmailVerification,
  resetPassword,
  signInWithEmail,
  signInWithGoogle,
  signOutUser,
  signUpWithEmail,
} from './src/services/firebaseAuth';
import {setCachedProfile} from './src/services/profile';
import { Colors } from './src/theme';
import {ThemeProvider, useTheme} from './src/context/ThemeContext';
import {useAppUsageStore} from './src/store/appUsageStore';
import {
  syncTimeUsageSnapshotToBackend,
  syncTimeUsageSessionToBackend,
} from './src/services/timeManagementBackend';
import {
  appendPendingUsageSegment,
  loadPendingUsageSegments,
  loadPersistedUsageByDaySeconds,
  migrateLegacyUsageIntoCurrentScope,
  savePendingUsageSegments,
  savePersistedUsageByDaySeconds,
  setUsagePersistenceScope,
} from './src/services/appUsagePersistence';

type ThemedAppShellProps = {
  children: React.ReactNode;
};

const ThemedAppShell: React.FC<ThemedAppShellProps> = ({children}) => {
  const {isDarkMode} = useTheme();
  const shellBackgroundColor = isDarkMode ? '#0D0D0F' : '#FFFFFF';

  return (
    <View style={[styles.root, {backgroundColor: shellBackgroundColor}]}>
      <StatusBar
        barStyle={isDarkMode ? 'light-content' : 'dark-content'}
        backgroundColor="transparent"
        translucent
      />
      {children}
    </View>
  );
};

const App = () => {
  const [booting, setBooting] = useState(true);
  const [activeScreen, setActiveScreen] = useState<'signIn' | 'signUp'>('signIn');
  const [fcmToken, setFcmToken] = useState('');
  const [user, setUser] = useState<FirebaseAuthTypes.User | null>(null);
  const userUid = user?.uid || '';
  const signUpInProgress = useRef(false);
  const usageSyncInFlightRef = useRef(false);
  const setUsageByDaySeconds = useAppUsageStore(state => state.setUsageByDaySeconds);
  const beginActiveSession = useAppUsageStore(state => state.beginActiveSession);
  const shouldAllowAuthenticatedApp =
    !!user &&
    (user.emailVerified ||
      (user.providerData.length > 0 &&
        !user.providerData.some(provider => provider.providerId === 'password')));

  const syncCurrentUserToBackend = useCallback(
    async (nextUser: FirebaseAuthTypes.User | null, displayName?: string) => {
      if (!nextUser) {
        setCachedProfile(null);
        return null;
      }

      const token = await nextUser.getIdToken(true);
      const body: {displayName?: string; fcmToken?: string} = {};

      if (displayName) {
        body.displayName = displayName;
      }
      if (fcmToken) {
        body.fcmToken = fcmToken;
      }

      const syncedUser =
        Object.keys(body).length > 0
          ? await syncUserWithBackendAndProfile(token, body)
          : await syncUserWithBackend(token);

      setCachedProfile(syncedUser);
      return syncedUser;
    },
    [fcmToken],
  );

  useEffect(() => {
    configureGoogleSignIn();

    const unsubscribe = auth().onAuthStateChanged(nextUser => {
      if (!signUpInProgress.current) {
        setUser(nextUser);
      }
    });

    return unsubscribe;
  }, []);

  const syncUsageSnapshotBestEffort = useCallback(async () => {
    if (!auth().currentUser) {
      return;
    }

    const usageByDaySeconds = useAppUsageStore
      .getState()
      .getUsageByDayWithLiveSession(Date.now());

    if (Object.keys(usageByDaySeconds).length === 0) {
      return;
    }

    try {
      const data = await syncTimeUsageSnapshotToBackend(usageByDaySeconds);
      if (data.usageByDaySeconds) {
        useAppUsageStore.getState().setUsageByDaySeconds(data.usageByDaySeconds);
        await savePersistedUsageByDaySeconds(data.usageByDaySeconds);
      }
    } catch {
      // Best effort snapshot sync.
    }
  }, []);

  const syncPendingUsageSessions = useCallback(async () => {
    if (usageSyncInFlightRef.current || !auth().currentUser) {
      return;
    }

    usageSyncInFlightRef.current = true;

    try {
      let pendingSegments = await loadPendingUsageSegments();
      if (pendingSegments.length === 0) {
        return;
      }

      const remainingSegments: typeof pendingSegments = [];

      for (let index = 0; index < pendingSegments.length; index += 1) {
        const segment = pendingSegments[index];

        try {
          const data = await syncTimeUsageSessionToBackend(segment.startedAtMs, segment.endedAtMs);
          if (data.usageByDaySeconds) {
            useAppUsageStore.getState().setUsageByDaySeconds(data.usageByDaySeconds);
            await savePersistedUsageByDaySeconds(data.usageByDaySeconds);
          }
        } catch {
          remainingSegments.push(...pendingSegments.slice(index));
          await syncUsageSnapshotBestEffort();
          break;
        }
      }

      await savePendingUsageSegments(remainingSegments);
    } finally {
      usageSyncInFlightRef.current = false;
    }
  }, [syncUsageSnapshotBestEffort]);

  const flushActiveSessionToBackend = useCallback(async (resumeSession: boolean) => {
    const segment = useAppUsageStore.getState().endActiveSession();
    const currentUser = auth().currentUser;

    if (!segment) {
      if (resumeSession && AppState.currentState === 'active') {
        useAppUsageStore.getState().beginActiveSession();
      }
      return;
    }

    await savePersistedUsageByDaySeconds(useAppUsageStore.getState().usageByDaySeconds);
    await appendPendingUsageSegment(segment);

    if (!currentUser) {
      if (resumeSession && AppState.currentState === 'active') {
        useAppUsageStore.getState().beginActiveSession();
      }
      return;
    }

    try {
      await syncPendingUsageSessions();
    } catch {
      // Best effort sync; usage continues to accumulate locally.
    } finally {
      if (resumeSession && AppState.currentState === 'active') {
        useAppUsageStore.getState().beginActiveSession();
      }
    }
  }, [syncPendingUsageSessions]);

  useEffect(() => {
    let active = true;

    const hydrateLocalUsage = async () => {
      setUsagePersistenceScope(userUid || 'anonymous');
      await migrateLegacyUsageIntoCurrentScope();

      const persistedUsage = await loadPersistedUsageByDaySeconds();
      if (active) {
        // Reset the live session boundary when switching accounts so usage is not mixed.
        useAppUsageStore.getState().endActiveSession();
        setUsageByDaySeconds(persistedUsage);
        if (AppState.currentState === 'active') {
          useAppUsageStore.getState().beginActiveSession();
        }
      }

      if (userUid) {
        await syncPendingUsageSessions();
      }
    };

    hydrateLocalUsage().catch(() => {
      // Local usage hydration is best effort.
    });

    return () => {
      active = false;
    };
  }, [setUsageByDaySeconds, syncPendingUsageSessions, userUid]);

  useEffect(() => {
    beginActiveSession();

    const subscription = AppState.addEventListener('change', nextState => {
      if (nextState === 'active') {
        beginActiveSession();
        return;
      }

      if (nextState === 'inactive' || nextState === 'background') {
        flushActiveSessionToBackend(false).catch(() => {
          // Best effort flush.
        });
      }
    });

    return () => {
      subscription.remove();
      flushActiveSessionToBackend(false).catch(() => {
        // Best effort flush.
      });
    };
  }, [beginActiveSession, flushActiveSessionToBackend]);

  useEffect(() => {
    let active = true;

    const loadFcmToken = async () => {
      try {
        const token = await getFcmToken();
        if (active) {
          setFcmToken(token);
        }
      } catch {
        // Notification setup is best effort and should not block auth.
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
    const unsubscribe = messaging().onMessage(async remoteMessage => {
      const messageType = remoteMessage.data?.type;
      const title = remoteMessage.notification?.title || '';
      const body = remoteMessage.notification?.body || '';

      if (messageType !== 'chat_message' || (!title && !body)) {
        return;
      }

      Alert.alert(title || 'New message', body || 'You received a new message.');
    });

    return unsubscribe;
  }, []);

  useEffect(() => {
    let cancelled = false;

    const syncAuthenticatedUser = async () => {
      if (!shouldAllowAuthenticatedApp || !user) {
        setCachedProfile(null);
        setBooting(false);
        return;
      }

      try {
        await syncCurrentUserToBackend(user);
      } catch {
        // Keep the user in the app even if backend sync is temporarily unavailable.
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
  }, [shouldAllowAuthenticatedApp, syncCurrentUserToBackend, user]);

  const handleEmailSignUp = async (name: string, email: string, password: string) => {
    signUpInProgress.current = true;
    try {
      await signUpWithEmail(email, password, name);
      // Best-effort sync: create the MongoDB user record right away.
      // If this fails (e.g. backend is temporarily unavailable), the record will
      // be created when the user verifies their email and signs in, because the
      // syncAuthenticatedUser effect also calls syncCurrentUserToBackend.
      try {
        await syncCurrentUserToBackend(auth().currentUser);
      } catch {
        // Non-blocking: the user is already created in Firebase and will be
        // synced to MongoDB on first successful sign-in.
      }
    } finally {
      if (auth().currentUser) {
        await signOutUser();
      }
      signUpInProgress.current = false;
      setUser(null);
    }
  };

  const handleResendVerificationEmail = (email: string, password: string) =>
    resendEmailVerification(email, password);

  const handleForgotPassword = async (email: string) => {
    await resetPassword(email);
  };

  const handleEmailSignIn = async (email: string, password: string) => {
    await signInWithEmail(email, password);
    const currentUser = auth().currentUser;
    await syncCurrentUserToBackend(currentUser);
  };

  const handleGoogleAuth = async () => {
    await signInWithGoogle();
    const currentUser = auth().currentUser;
    await syncCurrentUserToBackend(currentUser);
  };

  const handleSignOut = async () => {
    const currentUser = auth().currentUser;
    let token = '';

    if (currentUser) {
      try {
        token = await currentUser.getIdToken();
      } catch {
        // Sign-out should still continue even if the auth token cannot be refreshed.
      }
    }

    await signOutUser();

    if (token) {
      updateBackendFcmToken(token, '').catch(() => {
        // Best effort cleanup so stale tokens are less likely to remain attached.
      });
    }
    setCachedProfile(null);
  };

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <ThemedAppShell>
          {booting ? (
            <View style={styles.loadingScreen}>
              <ActivityIndicator size="large" color={Colors.accent.purple} />
            </View>
          ) : shouldAllowAuthenticatedApp ? (
            <RootNavigator onSignOut={handleSignOut} />
          ) : activeScreen === 'signUp' ? (
            <SignUpScreen
              onEmailSignUp={handleEmailSignUp}
              onEmailVerificationComplete={handleEmailSignIn}
              onResendVerificationEmail={handleResendVerificationEmail}
              onGoogleSignUp={handleGoogleAuth}
              onOpenSignIn={() => setActiveScreen('signIn')}
            />
          ) : (
            <SignInScreen
              onEmailSignIn={handleEmailSignIn}
              onForgotPassword={handleForgotPassword}
              onGoogleSignIn={handleGoogleAuth}
              onOpenSignUp={() => setActiveScreen('signUp')}
            />
          )}
        </ThemedAppShell>
      </ThemeProvider>
    </SafeAreaProvider>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.bg.primary,
  },
  loadingScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.bg.primary,
  },
});

export default App;
