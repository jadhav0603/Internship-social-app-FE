/* eslint-env jest */

jest.mock('@react-navigation/native', () => {
  const React = require('react');

  return {
    NavigationContainer: ({children}) => React.createElement(React.Fragment, null, children),
    useNavigation: () => ({
      navigate: jest.fn(),
    }),
    useRoute: () => ({
      name: 'Home',
    }),
  };
});

jest.mock('@react-navigation/native-stack', () => {
  const React = require('react');

  return {
    createNativeStackNavigator: () => ({
      Navigator: ({children}) => React.createElement(React.Fragment, null, children),
      Screen: ({children, component: Component}) => {
        if (typeof children === 'function') {
          return children({});
        }

        return Component ? React.createElement(Component) : null;
      },
    }),
  };
});

jest.mock('react-native-reanimated', () => {
  const ReactNative = require('react-native');

  return {
    __esModule: true,
    default: {
      FlatList: ReactNative.FlatList,
      View: ReactNative.View,
    },
    Extrapolation: {
      CLAMP: 'clamp',
    },
    interpolate: jest.fn(() => 1),
    useAnimatedScrollHandler: jest.fn((handlers) => handlers),
    useAnimatedStyle: jest.fn(() => ({})),
    useSharedValue: jest.fn((value) => ({value})),
  };
});

jest.mock('react-native-linear-gradient', () => {
  const ReactNative = require('react-native');
  return ReactNative.View;
});

jest.mock('@react-native-community/blur', () => {
  const ReactNative = require('react-native');
  return {
    BlurView: ReactNative.View,
  };
});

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
