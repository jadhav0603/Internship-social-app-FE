import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import {SafeAreaProvider} from 'react-native-safe-area-context';

jest.mock('../src/components/feed/FeedHeader', () => {
  const ReactModule = require('react');
  const {Pressable, View} = require('react-native');

  return {
    FeedHeader: ({
      onHeartPress,
      onSendPress,
    }: {
      onHeartPress?: () => void;
      onSendPress?: () => void;
    }) =>
      ReactModule.createElement(
        View,
        null,
        ReactModule.createElement(Pressable, {
          accessibilityLabel: 'Open messenger',
          onPress: onSendPress,
        }),
        ReactModule.createElement(Pressable, {
          accessibilityLabel: 'Show sign out',
          onPress: onHeartPress,
        }),
      ),
  };
});

jest.mock('../src/components/stories/StoriesRow', () => {
  const ReactModule = require('react');
  const {View} = require('react-native');

  return {
    StoriesRow: () => ReactModule.createElement(View, null),
  };
});

jest.mock('../src/components/feed/PostCard', () => {
  const ReactModule = require('react');
  const {View} = require('react-native');

  return {
    PostCard: () => ReactModule.createElement(View, null),
  };
});

jest.mock('../src/components/feed/UserDiscoverRow', () => {
  const ReactModule = require('react');
  const {View} = require('react-native');

  return {
    UserDiscoverRow: () => ReactModule.createElement(View, null),
  };
});

jest.mock('../src/components/navigation/BottomNavBar', () => {
  const ReactModule = require('react');
  const {View} = require('react-native');

  return {
    BottomNavBar: () => ReactModule.createElement(View, null),
  };
});

jest.mock('../src/components/loaders/SkeletonLoader', () => {
  const ReactModule = require('react');
  const {View} = require('react-native');

  return {
    FeedSkeleton: () => ReactModule.createElement(View, null),
  };
});

jest.mock('../src/components/feed/DynamicBackground', () => {
  const ReactModule = require('react');
  const {View} = require('react-native');

  return {
    DynamicBackground: () => ReactModule.createElement(View, null),
  };
});

jest.mock('../src/hooks/useFeed', () => ({
  useFeed: () => ({
    posts: [],
    isLoading: false,
    isRefreshing: false,
    loadFeed: jest.fn(),
    refreshFeed: jest.fn(),
    loadMore: jest.fn(),
    handleLike: jest.fn(),
    handleBookmark: jest.fn(),
  }),
}));

jest.mock('../src/store/feedStore', () => ({
  useFeedStore: (selector?: (state: unknown) => unknown) => {
    const state = {
      activePostUrl: null,
      setActivePostUrl: jest.fn(),
      setActiveTab: jest.fn(),
      updatePost: jest.fn(),
    };

    return selector ? selector(state) : state;
  },
}));

jest.mock('../src/store/chatStore', () => ({
  useChatStore: () => ({
    hydrateUnread: jest.fn(),
    upsertConversationUnread: jest.fn(),
    resetUnread: jest.fn(),
  }),
}));

jest.mock('../src/services/chatmessaging/chatSocketManager', () => ({
  ensureChatSocketConnected: jest.fn(() => Promise.resolve(null)),
  subscribeToChatSocketEvent: jest.fn(() => jest.fn()),
  subscribeToChatSocketLifecycle: jest.fn(() => jest.fn()),
  syncUnreadConversations: jest.fn(() => Promise.resolve({items: []})),
}));

import {HomeScreen} from '../src/screens/home/HomeScreen';

describe('HomeScreen', () => {
  it('renders the messenger shortcut in the header', async () => {
    const metrics = {
      frame: {x: 0, y: 0, width: 390, height: 844},
      insets: {top: 0, left: 0, right: 0, bottom: 0},
    };

    let renderer: ReactTestRenderer.ReactTestRenderer;
    ReactTestRenderer.act(() => {
      renderer = ReactTestRenderer.create(
        <SafeAreaProvider initialMetrics={metrics}>
          <HomeScreen />
        </SafeAreaProvider>,
      );
    });

    const root = renderer!.root;
    expect(root.findAllByProps({accessibilityLabel: 'Open messenger'}).length).toBeGreaterThan(0);
    ReactTestRenderer.act(() => {
      renderer!.unmount();
    });
  });
});
