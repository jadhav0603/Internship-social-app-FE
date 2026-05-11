import auth from '@react-native-firebase/auth';
import {GoogleSignin} from '@react-native-google-signin/google-signin';
import {isGoogleSignInReady} from '../config/firebase';
import {
  normalizeEmail,
  validateEmail,
  validatePassword,
  validateRequiredPassword,
} from '../utils/authValidation';

const ensureEmail = (email: string) => {
  const emailError = validateEmail(email);

  if (emailError) {
    throw new Error(emailError);
  }

  return normalizeEmail(email);
};

const ensurePassword = (password: string, requireStrongPassword = false) => {
  const passwordError = requireStrongPassword
    ? validatePassword(password)
    : validateRequiredPassword(password);

  if (passwordError) {
    throw new Error(passwordError);
  }
};

const getCurrentUser = () => auth().currentUser;

const getCurrentUserOrThrow = () => {
  const user = getCurrentUser();

  if (!user) {
    throw new Error('Authentication failed.');
  }

  return user;
};

const mapAuthError = (error: unknown) => {
  const code = typeof error === 'object' && error !== null && 'code' in error ? error.code : '';

  switch (code) {
    case 'auth/email-already-in-use':
      return 'That email address is already in use.';
    case 'auth/invalid-email':
      return 'Enter a valid email address.';
    case 'auth/operation-not-allowed':
      return 'Email/password sign-up is disabled in Firebase. Enable the Email/Password provider in Firebase Console.';
    case 'auth/invalid-credential':
      return 'Invalid credentials. Check your email and password.';
    case 'auth/user-not-found':
      return 'No account was found for that email.';
    case 'auth/wrong-password':
      return 'Incorrect password.';
    case 'auth/user-disabled':
      return 'This account has been disabled.';
    case 'auth/weak-password':
      return 'Choose a stronger password with at least 8 characters, uppercase, lowercase, number, and special character.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Try again in a moment.';
    case 'auth/network-request-failed':
      return 'Network error. Check your internet connection and try again.';
    case 'auth/configuration-not-found':
      return 'Firebase authentication is not configured correctly for this app.';
    default:
      return error instanceof Error ? error.message : 'Authentication failed.';
  }
};

const ensureDisplayName = (displayName: string) => {
  const normalizedDisplayName = displayName.trim();

  if (!normalizedDisplayName) {
    throw new Error('Name is required.');
  }

  return normalizedDisplayName;
};

export const signInWithEmail = async (email: string, password: string) => {
  try {
    const normalizedEmail = ensureEmail(email);
    ensurePassword(password);
    await auth().signInWithEmailAndPassword(normalizedEmail, password);
    const user = getCurrentUserOrThrow();
    await user.reload();

    if (!user.emailVerified) {
      await auth().signOut();
      throw new Error(
        'Verify your email before signing in. You can resend the verification link from the sign-in screen.',
      );
    }
  } catch (error) {
    throw new Error(mapAuthError(error));
  }
};

export const signUpWithEmail = async (email: string, password: string, displayName: string) => {
  try {
    const normalizedEmail = ensureEmail(email);
    const normalizedDisplayName = ensureDisplayName(displayName);
    ensurePassword(password, true);
    await auth().createUserWithEmailAndPassword(normalizedEmail, password);
    const user = getCurrentUserOrThrow();
    await user.updateProfile({displayName: normalizedDisplayName});
    await user.sendEmailVerification();

    return {
      email: normalizedEmail,
    };
  } catch (error) {
    throw new Error(mapAuthError(error));
  }
};

export const resendEmailVerification = async (email: string, password: string) => {
  try {
    const normalizedEmail = ensureEmail(email);
    ensurePassword(password);
    await auth().signInWithEmailAndPassword(normalizedEmail, password);
    const user = getCurrentUserOrThrow();
    await user.reload();

    if (user.emailVerified) {
      await auth().signOut();

      return {
        alreadyVerified: true,
      };
    }

    await user.sendEmailVerification();
    await auth().signOut();

    return {
      alreadyVerified: false,
    };
  } catch (error) {
    throw new Error(mapAuthError(error));
  }
};

export const resetPassword = async (email: string) => {
  try {
    const normalizedEmail = ensureEmail(email);
    await auth().sendPasswordResetEmail(normalizedEmail);
  } catch (error) {
    throw new Error(mapAuthError(error));
  }
};

export const signInWithGoogle = async () => {
  try {
    if (!isGoogleSignInReady()) {
      throw new Error(
        'Add your Firebase web client ID in src/config/firebase.ts before using Google sign-in.',
      );
    }

    await GoogleSignin.hasPlayServices({showPlayServicesUpdateDialog: true});
    const result = await GoogleSignin.signIn();

    if (result.type !== 'success') {
      return;
    }

    const {idToken} = result.data;
    if (!idToken) {
      throw new Error('Google sign-in did not return an ID token.');
    }

    const googleCredential = auth.GoogleAuthProvider.credential(idToken);
    await auth().signInWithCredential(googleCredential);
  } catch (error) {
    throw new Error(mapAuthError(error));
  }
};

export const signOutUser = async () => {
  const currentUser = auth().currentUser;
  const usesGoogleProvider = currentUser?.providerData?.some(
    provider => provider.providerId === 'google.com',
  );

  if (usesGoogleProvider) {
    await Promise.allSettled([GoogleSignin.signOut(), auth().signOut()]);
    return;
  }

  await auth().signOut();
};

export const reauthenticateCurrentUserForSensitiveAction = async (currentPassword?: string) => {
  const currentUser = auth().currentUser;

  if (!currentUser) {
    throw new Error('User is not authenticated.');
  }

  const providerIds = currentUser.providerData?.map(provider => provider.providerId) || [];
  const hasGoogleProvider = providerIds.includes('google.com');
  const hasPasswordProvider = providerIds.includes('password');

  if (hasGoogleProvider && !currentPassword) {
    if (!isGoogleSignInReady()) {
      throw new Error('Google sign-in is not configured on this app.');
    }

    try {
      await GoogleSignin.hasPlayServices({showPlayServicesUpdateDialog: true});
      const result = await GoogleSignin.signIn();

      if (result.type !== 'success' || !result.data.idToken) {
        throw new Error('Google reauthentication was cancelled.');
      }

      const credential = auth.GoogleAuthProvider.credential(result.data.idToken);
      await currentUser.reauthenticateWithCredential(credential);
      return;
    } catch (error) {
      throw new Error(mapAuthError(error));
    }
  }

  if (hasPasswordProvider) {
    if (!currentUser.email) {
      throw new Error('This account does not have an email to reauthenticate.');
    }

    if (!currentPassword) {
      throw new Error('Current password is required.');
    }

    try {
      const credential = auth.EmailAuthProvider.credential(currentUser.email, currentPassword);
      await currentUser.reauthenticateWithCredential(credential);
      return;
    } catch (error) {
      throw new Error(mapAuthError(error));
    }
  }

  throw new Error('Could not reauthenticate this account. Please sign in again and retry.');
};
