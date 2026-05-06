/* eslint-env jest */

jest.mock('@react-native-firebase/auth', () => {
  const currentUser = {
    updateProfile: jest.fn(() => Promise.resolve()),
  };

  const authInstance = {
    currentUser,
    onAuthStateChanged: callback => {
      callback(null);
      return jest.fn();
    },
    createUserWithEmailAndPassword: jest.fn(() => Promise.resolve({user: null})),
    signInWithEmailAndPassword: jest.fn(() => Promise.resolve({user: null})),
    signInWithCredential: jest.fn(() => Promise.resolve({user: null})),
    sendPasswordResetEmail: jest.fn(() => Promise.resolve()),
    signOut: jest.fn(() => Promise.resolve()),
  };

  const authModule = jest.fn(() => authInstance);
  authModule.GoogleAuthProvider = {
    credential: jest.fn(() => ({providerId: 'google.com', token: 'token', secret: ''})),
  };

  return {
    __esModule: true,
    default: authModule,
  };
});

jest.mock('@react-native-google-signin/google-signin', () => ({
  GoogleSignin: {
    configure: jest.fn(),
    hasPlayServices: jest.fn(() => Promise.resolve(true)),
    signIn: jest.fn(() =>
      Promise.resolve({
        type: 'success',
        data: {
          idToken: 'test-id-token',
          serverAuthCode: null,
          scopes: [],
          user: {
            id: '1',
            name: 'Test User',
            email: 'test@example.com',
            photo: null,
            familyName: null,
            givenName: null,
          },
        },
      }),
    ),
    signOut: jest.fn(() => Promise.resolve(null)),
  },
}));

jest.mock('@react-native-firebase/messaging', () => {
  const messagingInstance = {
    getToken: jest.fn(() => Promise.resolve('test-fcm-token')),
    onTokenRefresh: jest.fn(() => jest.fn()),
    registerDeviceForRemoteMessages: jest.fn(() => Promise.resolve()),
    requestPermission: jest.fn(() => Promise.resolve(1)),
  };

  const messagingModule = jest.fn(() => messagingInstance);
  messagingModule.AuthorizationStatus = {
    NOT_DETERMINED: -1,
    DENIED: 0,
    AUTHORIZED: 1,
    PROVISIONAL: 2,
    EPHEMERAL: 3,
  };

  return {
    __esModule: true,
    default: messagingModule,
    AuthorizationStatus: messagingModule.AuthorizationStatus,
  };
});
