/**
 * @format
 */

import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import App from '../App';

jest.mock('../src/navigation/RootNavigator', () => {
  const ReactModule = require('react');
  const {View} = require('react-native');

  return {
    RootNavigator: () => ReactModule.createElement(View, {testID: 'root-navigator'}),
  };
});

jest.mock('../src/screens/Auth_Screens/SignInScreen', () => {
  const ReactModule = require('react');
  const {View} = require('react-native');

  return () => ReactModule.createElement(View, {testID: 'sign-in-screen'});
});

jest.mock('../src/screens/Auth_Screens/SignUpScreen', () => {
  const ReactModule = require('react');
  const {View} = require('react-native');

  return () => ReactModule.createElement(View, {testID: 'sign-up-screen'});
});

test('renders correctly', async () => {
  await ReactTestRenderer.act(() => {
    ReactTestRenderer.create(<App />);
  });
});
