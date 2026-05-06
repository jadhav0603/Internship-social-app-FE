import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import {SafeAreaProvider} from 'react-native-safe-area-context';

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
    };

    return selector ? selector(state) : state;
  },
}));

import {HomeScreen} from '../src/screens/home/HomeScreen';

describe('HomeScreen sign out shortcut', () => {
  it('shows and runs sign out from the header heart button', async () => {
    const onSignOut = jest.fn(() => Promise.resolve());
    const metrics = {
      frame: {x: 0, y: 0, width: 390, height: 844},
      insets: {top: 0, left: 0, right: 0, bottom: 0},
    };

    let renderer: ReactTestRenderer.ReactTestRenderer;
    await ReactTestRenderer.act(async () => {
      renderer = ReactTestRenderer.create(
        <SafeAreaProvider initialMetrics={metrics}>
          <HomeScreen onSignOut={onSignOut} />
        </SafeAreaProvider>,
      );
    });

    const root = renderer!.root;
    const heartButton = root.findByProps({accessibilityLabel: 'Show sign out'});

    await ReactTestRenderer.act(async () => {
      heartButton.props.onPress();
    });

    const signOutButton = root.findByProps({accessibilityLabel: 'Sign out'});

    await ReactTestRenderer.act(async () => {
      await signOutButton.props.onPress();
    });

    expect(onSignOut).toHaveBeenCalledTimes(1);
  });
});
