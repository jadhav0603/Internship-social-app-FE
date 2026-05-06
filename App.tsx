import React, {useCallback, useEffect, useState} from 'react';
import auth, {FirebaseAuthTypes} from '@react-native-firebase/auth';
import {ActivityIndicator, StyleSheet, View} from 'react-native';
import {RootNavigator} from './src/navigation/RootNavigator';
import SignInScreen from './src/screens/Auth_Screens/SignInScreen';
import SignUpScreen from './src/screens/Auth_Screens/SignUpScreen';
import {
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
import { Colors } from './src/theme';

const App = () => {
  const [booting, setBooting] = useState(true);
  const [activeScreen, setActiveScreen] = useState<'signIn' | 'signUp'>('signIn');
  const [fcmToken, setFcmToken] = useState('');
  const [user, setUser] = useState<FirebaseAuthTypes.User | null>(null);

  const syncCurrentUserToBackend = useCallback(async (nextUser: FirebaseAuthTypes.User | null) => {
    if (!nextUser) {
      return null;
    }

      const token = await nextUser.getIdToken(true);
      const syncedUser = fcmToken
        ? await syncUserWithBackendAndFcmToken(token, fcmToken)
        : await syncUserWithBackend(token);

    return syncedUser;
  }, [fcmToken]);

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

  const handleEmailSignUp = async (name: string, email: string, password: string) => {
    await signUpWithEmail(name, email, password);
    await syncCurrentUserToBackend(auth().currentUser);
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
  };

  let content;

  if (booting) {
    content = (
      <View style={styles.loadingScreen}>
        <ActivityIndicator size="large" color={Colors.accent.purple} />
      </View>
    );
  }

  if (user) {
    return <RootNavigator onSignOut={handleSignOut} />;
  }

  if (activeScreen === 'signUp') {
    return (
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
    backgroundColor: Colors.bg.primary,
  },
});

export default App;
