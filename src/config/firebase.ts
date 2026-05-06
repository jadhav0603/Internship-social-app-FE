import {GoogleSignin} from '@react-native-google-signin/google-signin';

export const GOOGLE_WEB_CLIENT_ID =
  '336152291390-pj9ooe4sri6ep1hn2984u6qrfblaq15e.apps.googleusercontent.com';

export const configureGoogleSignIn = () => {
  GoogleSignin.configure({
    webClientId: GOOGLE_WEB_CLIENT_ID,
  });
};

export const isGoogleSignInReady = () => Boolean(GOOGLE_WEB_CLIENT_ID);
