import React from 'react';
import {NavigationContainer} from '@react-navigation/native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {HomeScreen} from '../screens/home/HomeScreen';
import {SearchScreen} from '../screens/search/SearchScreen';
import {ProfileScreen} from '../screens/profile/ProfileScreen';
import {ReelsScreen} from '../screens/reels/ReelsScreen';
import {SettingsNavigator} from './SettingsNavigator';

export type RootStackParamList = {
  Home: undefined;
  Search: undefined;
  Profile: undefined;
  Reels: undefined;
  Settings: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

type RootNavigatorProps = {
  onSignOut: () => Promise<void>;
};

export const RootNavigator: React.FC<RootNavigatorProps> = ({onSignOut}) => (
  <NavigationContainer>
    <Stack.Navigator
      initialRouteName="Home"
      screenOptions={{headerShown: false, animation: 'fade'}}>
      <Stack.Screen name="Home">
        {() => <HomeScreen onSignOut={onSignOut} />}
      </Stack.Screen>
      <Stack.Screen name="Search" component={SearchScreen} />
      <Stack.Screen name="Profile" component={ProfileScreen} />
      <Stack.Screen name="Reels" component={ReelsScreen} />
      <Stack.Screen name="Settings" options={{animation: 'slide_from_right'}}>
        {() => <SettingsNavigator onSignOut={onSignOut} />}
      </Stack.Screen>
    </Stack.Navigator>
  </NavigationContainer>
);
