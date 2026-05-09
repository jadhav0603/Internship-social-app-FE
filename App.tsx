import React, {useCallback, useEffect, useRef, useState} from 'react';
import auth, {getAuth, FirebaseAuthTypes} from '@react-native-firebase/auth';
import {ActivityIndicator, AppState, StatusBar, AppState, StyleSheet, View} from 'react-native';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {RootNavigator} from './src/navigation/RootNavigator';
import SignInScreen from './src/screens/Auth_Screens/SignInScreen';
import SignUpScreen from './src/screens/Auth_Screens/SignUpScreen';
import {
  resendForgotPasswordOtp,
  resendSignupOtp,
  startForgotPasswordOtp,
  startSignupOtp,
  syncUserWithBackend,
  syncUserWithBackendAndFcmToken,
  updateBackendFcmToken,
  verifyForgotPasswordOtp,
  verifySignupOtp,
} from './src/services/backendAuth';
import {configureGoogleSignIn} from './src/config/firebase';
import {getFcmToken, subscribeToFcmTokenRefresh} from './src/services/fcmToken';
import {
  signInWithEmail,
  signInWithGoogle,
  signOutUser,
} from './src/services/firebaseAuth';
import {setCachedProfile} from './src/services/profile';
import { Colors } from './src/theme';
import {ThemeProvider} from './src/context/ThemeContext';
import {useAppUsageStore} from './src/store/appUsageStore';
import {
  fetchTimeManagementFromBackend,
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

const App = () => {
  const [booting, setBooting] = useState(true);
  const [activeScreen, setActiveScreen] = useState<'signIn' | 'signUp'>('signIn');
  const [fcmToken, setFcmToken] = useState('');
  const [user, setUser] = useState<FirebaseAuthTypes.User | null>(null);
  const beginActiveSession = useAppUsageStore(state => state.beginActiveSession);
  const setUsageByDaySeconds = useAppUsageStore(state => state.setUsageByDaySeconds);
  const usageSyncInFlightRef = useRef(false);
  const lastUsageScopeUidRef = useRef<string | null>(null);

  const syncCurrentUserToBackend = useCallback(async (nextUser: FirebaseAuthTypes.User | null) => {
    if (!nextUser) {
      setCachedProfile(null);
      return null;
    }

    const token = await nextUser.getIdToken(true);
    const syncedUser = fcmToken
      ? await syncUserWithBackendAndFcmToken(token, fcmToken)
      : await syncUserWithBackend(token);

    setCachedProfile(syncedUser);
    return syncedUser;
  }, [fcmToken]);

  useEffect(() => {
    configureGoogleSignIn();

    const unsubscribe = auth().onAuthStateChanged(nextUser => {
      const applyAuthState = async () => {
        const nextUid = nextUser?.uid ?? null;
        if (lastUsageScopeUidRef.current !== nextUid) {
          lastUsageScopeUidRef.current = nextUid;
          setUsagePersistenceScope(nextUid);
          if (nextUid) {
            await migrateLegacyUsageIntoCurrentScope();
          }
          useAppUsageStore.setState({usageByDaySeconds: {}, activeSessionStartMs: null});
          if (nextUser && AppState.currentState === 'active') {
            useAppUsageStore.getState().beginActiveSession();
          }
        }

        setUser(nextUser);
      };

      void applyAuthState();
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
      const persistedUsage = await loadPersistedUsageByDaySeconds();
      if (active) {
        setUsageByDaySeconds(persistedUsage);
      }
    };

    void hydrateLocalUsage();

    return () => {
      active = false;
    };
  }, [setUsageByDaySeconds, user?.uid]);

  useEffect(() => {
    beginActiveSession();

    const subscription = AppState.addEventListener('change', nextState => {
      if (nextState === 'active') {
        beginActiveSession();
        return;
      }

      if (nextState === 'inactive' || nextState === 'background') {
        void flushActiveSessionToBackend(false);
      }
    });

    return () => {
      subscription.remove();
      void flushActiveSessionToBackend(false);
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
    let cancelled = false;

    const syncAuthenticatedUser = async () => {
      if (!user) {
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
  }, [syncCurrentUserToBackend, user]);

  useEffect(() => {
    let cancelled = false;

    const hydrateUsageFromBackend = async () => {
      if (!user) {
        return;
      }

      try {
        const data = await fetchTimeManagementFromBackend();
        if (!cancelled && data.usageByDaySeconds) {
          setUsageByDaySeconds(data.usageByDaySeconds);
          await savePersistedUsageByDaySeconds(data.usageByDaySeconds);
        }
      } catch {
        // Usage can still render from local memory if backend fetch fails.
      }

      try {
        await syncPendingUsageSessions();
      } catch {
        // Best effort sync; pending segments remain queued locally.
      }

      await syncUsageSnapshotBestEffort();
    };

    void hydrateUsageFromBackend();

    return () => {
      cancelled = true;
    };
  }, [setUsageByDaySeconds, syncPendingUsageSessions, syncUsageSnapshotBestEffort, user]);

  useEffect(() => {
    if (!user) {
      return undefined;
    }

    const intervalId = setInterval(() => {
      if (AppState.currentState === 'active') {
        void (async () => {
          await flushActiveSessionToBackend(true);
          await syncUsageSnapshotBestEffort();
        })();
      }
    }, 60 * 1000);

    return () => {
      clearInterval(intervalId);
    };
  }, [flushActiveSessionToBackend, syncUsageSnapshotBestEffort, user]);

  const handleEmailSignUpStart = (name: string, email: string, password: string) =>
    startSignupOtp({
      displayName: name,
      email,
      password,
    });

  const handleEmailSignupVerification = async (email: string, password: string, otp: string) => {
    await verifySignupOtp({email, otp});
    await signInWithEmail(email, password);
    await syncCurrentUserToBackend(getAuth().currentUser);
  };

  const handleEmailSignupResendOtp = (email: string) => resendSignupOtp({email});

  const handleForgotPasswordStart = (email: string) => startForgotPasswordOtp({email});

  const handleForgotPasswordVerify = (email: string, otp: string, newPassword: string) =>
    verifyForgotPasswordOtp({
      email,
      otp,
      newPassword,
    }).then(() => undefined);

  const handleForgotPasswordResendOtp = (email: string) => resendForgotPasswordOtp({email});

  const handleEmailSignIn = async (email: string, password: string) => {
    await signInWithEmail(email, password);
    await syncCurrentUserToBackend(getAuth().currentUser);
  };

  const handleGoogleAuth = async () => {
    await signInWithGoogle();
    await syncCurrentUserToBackend(getAuth().currentUser);
  };

  const handleSignOut = async () => {
    const currentUser = auth().currentUser;

    // Capture any in-flight active usage before auth state changes.
    await flushActiveSessionToBackend(false);

    if (currentUser) {
      try {
        const token = await currentUser.getIdToken();
        await updateBackendFcmToken(token, '');
      } catch {
        // Best effort cleanup so stale tokens are less likely to remain attached.
      }
    }

    await signOutUser();
    setCachedProfile(null);
  };

  let content;

  if (booting) {
    return (
      <SafeAreaProvider>
        <ThemeProvider>
          <View style={styles.loadingScreen}>
            <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
            <ActivityIndicator size="large" color={Colors.accent.purple} />
          </View>
        </ThemeProvider>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <View style={styles.root}>
          <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
          {user ? (
            <RootNavigator onSignOut={handleSignOut} />
          ) : activeScreen === 'signUp' ? (
            <SignUpScreen
              onEmailSignUp={handleEmailSignUpStart}
              onVerifyOtp={handleEmailSignupVerification}
              onResendOtp={handleEmailSignupResendOtp}
              onGoogleSignUp={handleGoogleAuth}
              onOpenSignIn={() => setActiveScreen('signIn')}
            />
          ) : (
            <SignInScreen
              onEmailSignIn={handleEmailSignIn}
              onForgotPasswordStart={handleForgotPasswordStart}
              onForgotPasswordVerify={handleForgotPasswordVerify}
              onForgotPasswordResendOtp={handleForgotPasswordResendOtp}
              onGoogleSignIn={handleGoogleAuth}
              onOpenSignUp={() => setActiveScreen('signUp')}
            />
          )}
        </View>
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
