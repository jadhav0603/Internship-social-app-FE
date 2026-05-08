import React, {useCallback, useEffect, useRef, useState} from 'react';
import auth, {FirebaseAuthTypes} from '@react-native-firebase/auth';
import {ActivityIndicator, StatusBar, StyleSheet, View} from 'react-native';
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
import {Colors} from './src/theme';

const App = () => {
  const [booting, setBooting] = useState(true);
  const [activeScreen, setActiveScreen] = useState<'signIn' | 'signUp'>('signIn');
  const [fcmToken, setFcmToken] = useState('');
  const [user, setUser] = useState<FirebaseAuthTypes.User | null>(null);
  const signUpInProgress = useRef(false);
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
      if (!shouldAllowAuthenticatedApp || !user) {
        setCachedProfile(null);
        setBooting(false);
        return;
      }

      try {
        await syncCurrentUserToBackend(user, user.displayName || undefined);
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
        await syncCurrentUserToBackend(auth().currentUser, name);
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
    await syncCurrentUserToBackend(currentUser, currentUser?.displayName || undefined);
  };

  const handleGoogleAuth = async () => {
    await signInWithGoogle();
    const currentUser = auth().currentUser;
    await syncCurrentUserToBackend(currentUser, currentUser?.displayName || undefined);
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

  if (booting) {
    return (
      <SafeAreaProvider>
      <View style={styles.loadingScreen}>
        <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
        <ActivityIndicator size="large" color={Colors.accent.purple} />
      </View>
      </SafeAreaProvider>
    );
  }

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      {shouldAllowAuthenticatedApp ? (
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
    </View>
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
