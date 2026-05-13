import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {SettingsScreen} from '../screens/settings/SettingsScreen';
import {EditProfileScreen} from '../screens/settings/EditProfileScreen';
import {ChangePasswordScreen} from '../screens/settings/ChangePasswordScreen';
import {PrivacySettingsScreen} from '../screens/settings/PrivacySettingsScreen';
import {SavedPostsScreen} from '../screens/settings/SavedPostsScreen';
import {FavouritesScreen} from '../screens/settings/FavouritesScreen';
import {BlockedAccountsScreen} from '../screens/settings/BlockedAccountsScreen';
import {TimeManagementScreen} from '../screens/settings/TimeManagementScreen';
import {AboutScreen} from '../screens/settings/AboutScreen';

export type SettingsStackParamList = {
  SettingsHome: undefined;
  EditProfile: undefined;
  ChangePassword: undefined;
  PrivacySettings: undefined;
  SavedPosts: undefined;
  Favourites: undefined;
  BlockedAccounts: undefined;
  TimeManagement: undefined;
  About: undefined;
};

const Stack = createNativeStackNavigator<SettingsStackParamList>();

type SettingsNavigatorProps = {
  onSignOut: () => Promise<void>;
};

export const SettingsNavigator: React.FC<SettingsNavigatorProps> = ({onSignOut}) => (
  <Stack.Navigator
    initialRouteName="SettingsHome"
    screenOptions={{
      headerShown: false,
      animation: 'slide_from_right',
    }}>
    <Stack.Screen name="SettingsHome">
      {() => <SettingsScreen onSignOut={onSignOut} />}
    </Stack.Screen>
    <Stack.Screen name="EditProfile" component={EditProfileScreen} />
    <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} />
    <Stack.Screen name="PrivacySettings" component={PrivacySettingsScreen} />
    <Stack.Screen name="SavedPosts" component={SavedPostsScreen} />
    <Stack.Screen name="Favourites" component={FavouritesScreen} />
    <Stack.Screen name="BlockedAccounts" component={BlockedAccountsScreen} />
    <Stack.Screen name="TimeManagement" component={TimeManagementScreen} />
    <Stack.Screen name="About" component={AboutScreen} />
  </Stack.Navigator>
);
