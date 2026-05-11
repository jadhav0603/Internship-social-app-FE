import React, {useCallback, useEffect, useRef, useState} from 'react';
import auth, {getAuth, FirebaseAuthTypes} from '@react-native-firebase/auth';
import messaging from '@react-native-firebase/messaging';
import {ActivityIndicator, Alert, AppState, StatusBar, StyleSheet, View} from 'react-native';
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
import {Colors} from './src/theme';

const App = () => {
  const [booting, setBooting] = useState(true);
  const [activeScreen, setActiveScreen] = useState<'signIn' | 'signUp'>('signIn');
  const [fcmToken, setFcmToken] = useState('');
  const [user, setUser] = useState<FirebaseAuthTypes.User | null>(null);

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

  const handleEmailSignUpStart = (name: string, email: string, password: string) =>
    startSignupOtp({
      displayName: name,
      email,
      password,
    });

  const handleEmailSignupVerification = async (email: string, password: string, otp: string) => {
    await verifySignupOtp({email, otp});
    await signInWithEmail(email, password);
    await syncCurrentUserToBackend(auth().currentUser);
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
    setCachedProfile(null);
  };

  if (booting) {
    return (
      <View style={styles.loadingScreen}>
        <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
        <ActivityIndicator size="large" color={Colors.accent.purple} />
      </View>
    );
  }

  return (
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
