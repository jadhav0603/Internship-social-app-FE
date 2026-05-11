/* eslint-env jest */

jest.mock('@react-navigation/native', () => {
  const React = require('react');

  return {
    NavigationContainer: ({children}) => React.createElement(React.Fragment, null, children),
    useIsFocused: () => true,
    useNavigation: () => ({
      navigate: jest.fn(),
      goBack: jest.fn(),
    }),
    useIsFocused: () => true,
    useRoute: () => ({
      name: 'Home',
    }),
  };
});

jest.mock('@react-navigation/bottom-tabs', () => {
  const React = require('react');

  return {
    createBottomTabNavigator: () => ({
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
  const React = require('react');
  const ReactNative = require('react-native');
  const MockFlatList = ({
    data = [],
    keyExtractor,
    ListFooterComponent,
    ListHeaderComponent,
    renderItem,
  }) => {
    const header =
      typeof ListHeaderComponent === 'function'
        ? React.createElement(ListHeaderComponent)
        : ListHeaderComponent;
    const footer =
      typeof ListFooterComponent === 'function'
        ? React.createElement(ListFooterComponent)
        : ListFooterComponent;
    const items = data.map((item, index) => {
      const key = keyExtractor ? keyExtractor(item, index) : String(index);
      return React.createElement(
        React.Fragment,
        {key},
        renderItem ? renderItem({item, index}) : null,
      );
    });

    return React.createElement(ReactNative.View, null, header, items, footer);
  };

  return {
    __esModule: true,
    default: {
      createAnimatedComponent: jest.fn((Component) => Component),
      FlatList: MockFlatList,
      Image: ReactNative.Image,
      View: ReactNative.View,
      createAnimatedComponent: Component => Component,
    },
    FadeIn: {},
    FadeInDown: {},
    Layout: {},
    Easing: {
      ease: jest.fn(),
      out: jest.fn((easing) => easing),
    },
    FadeIn: {
      duration: jest.fn(() => ({})),
    },
    FadeInDown: {
      duration: jest.fn(() => ({})),
    },
    Layout: {
      springify: jest.fn(() => ({})),
    },
    Extrapolation: {
      CLAMP: 'clamp',
    },
    createAnimatedComponent: Component => Component,
    interpolate: jest.fn(() => 1),
    useAnimatedScrollHandler: jest.fn((handlers) => handlers),
    useAnimatedStyle: jest.fn(() => ({})),
    useSharedValue: jest.fn((value) => ({value})),
    withTiming: jest.fn((value) => value),
  };
});

jest.mock('react-native-image-picker', () => ({
  launchCamera: jest.fn(() => Promise.resolve({didCancel: false, assets: []})),
  launchImageLibrary: jest.fn(() => Promise.resolve({didCancel: false, assets: []})),
}));

jest.mock('@d11/react-native-fast-image', () => {
  const React = require('react');
  const ReactNative = require('react-native');

  const FastImage = React.forwardRef((props, ref) =>
    React.createElement(ReactNative.Image, {...props, ref}),
  );

  FastImage.resizeMode = {
    contain: 'contain',
    cover: 'cover',
    stretch: 'stretch',
    center: 'center',
  };
  FastImage.priority = {
    low: 'low',
    normal: 'normal',
    high: 'high',
  };
  FastImage.cacheControl = {
    immutable: 'immutable',
    web: 'web',
    cacheOnly: 'cacheOnly',
  };

  return FastImage;
});

jest.mock('react-native-modal', () => {
  const React = require('react');
  const ReactNative = require('react-native');

  return ({children, isVisible}) =>
    isVisible ? React.createElement(ReactNative.View, null, children) : null;
});

jest.mock('react-native-linear-gradient', () => {
  const ReactNative = require('react-native');
  return ReactNative.View;
});

jest.mock('react-native-image-picker', () => ({
  launchCamera: jest.fn(() => Promise.resolve({assets: []})),
  launchImageLibrary: jest.fn(() => Promise.resolve({assets: []})),
}));

jest.mock('react-native-modal', () => {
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
    emailVerified: false,
    reload: jest.fn(() => Promise.resolve()),
    sendEmailVerification: jest.fn(() => Promise.resolve()),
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

const ReactNative = require('react-native');

const createAnimationMock = () => ({
  start: jest.fn((callback) => callback?.({finished: true})),
  stop: jest.fn(),
  reset: jest.fn(),
});

ReactNative.Animated.timing = jest.fn(() => createAnimationMock());
ReactNative.Animated.spring = jest.fn(() => createAnimationMock());
ReactNative.Animated.decay = jest.fn(() => createAnimationMock());
