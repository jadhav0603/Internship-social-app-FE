import React, {useEffect, useState} from 'react';
import auth, {FirebaseAuthTypes} from '@react-native-firebase/auth';
import {ActivityIndicator, StyleSheet, View} from 'react-native';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import AuthHomeScreen from './src/screens/AuthHomeScreen';
import SignInScreen from './src/screens/SignInScreen';
import SignUpScreen from './src/screens/SignUpScreen';
import Search from './src/screens/search/Search';
import {
  type BackendUser,
  syncUserWithBackend,
  syncUserWithBackendAndFcmToken,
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
  const [userView, setUserView] = useState<'home' | 'search'>('home');
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [backendUser, setBackendUser] = useState<BackendUser | null>(null);
  const [fcmToken, setFcmToken] = useState('');
  const [user, setUser] = useState<FirebaseAuthTypes.User | null>(null);

  const syncCurrentUserToBackend = async (nextUser: FirebaseAuthTypes.User | null) => {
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
  };

  useEffect(() => {
    configureGoogleSignIn();

    const unsubscribe = auth().onAuthStateChanged(nextUser => {
      setUser(nextUser);
    });

    return unsubscribe;
  }, []);

  useEffect(() => {
    if (user) {
      setUserView('home');
    }
  }, [user]);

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

  const handleEmailSignUp = async (email: string, password: string) => {
    await signUpWithEmail(email, password);
    await syncCurrentUserToBackend(auth().currentUser);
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
      } catch (_error) {
        // Best effort cleanup so stale tokens are less likely to remain attached.
      }
    }

    await signOutUser();
    setAuthNotice(null);
  };

  let content;

  if (booting) {
    content = (
      <View style={styles.loadingScreen}>
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    );
  } else if (user) {
    content =
      userView === 'search' ? (
        <Search onGoBack={() => setUserView('home')} />
      ) : (
        <AuthHomeScreen
          backendUser={backendUser}
          user={user}
          onSignOut={handleSignOut}
          successMessage={authNotice}
          onDismissSuccessMessage={() => setAuthNotice(null)}
          onOpenSearch={() => setUserView('search')}
        />
      );
  } else if (activeScreen === 'signUp') {
    content = (
      <SignUpScreen
        onEmailSignUp={handleEmailSignUp}
        onGoogleSignUp={handleGoogleAuth}
        onOpenSignIn={() => setActiveScreen('signIn')}
      />
    );
  } else {
    content = (
      <SignInScreen
        onEmailSignIn={handleEmailSignIn}
        onGoogleSignIn={handleGoogleAuth}
        onForgotPassword={resetPassword}
        onOpenSignUp={() => setActiveScreen('signUp')}
      />
    );
  }

  return <SafeAreaProvider>{content}</SafeAreaProvider>;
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
