// ─────────────────────────────────────────────
//  RootNavigator — App navigation structure
// ─────────────────────────────────────────────
import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { HomeScreen }    from '../screens/home/HomeScreen';
import { SearchScreen }  from '../screens/search/SearchScreen';
import { RecentSearchesScreen } from '../screens/search/RecentSearchesScreen';
import { ProfileScreen } from '../screens/profile/ProfileScreen';
import { ReelsScreen }   from '../screens/reels/ReelsScreen';
import { SettingsScreen } from '../screens/settings/SettingsScreen';

export type RootStackParamList = {
  Home:     undefined;
  Search:   undefined;
  RecentSearches: undefined;
  Profile:  undefined;
  Reels:    undefined;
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
      screenOptions={{ headerShown: false, animation: 'fade' }}
    >
      <Stack.Screen name="Home">
        {() => <HomeScreen onSignOut={onSignOut} />}
      </Stack.Screen>
      <Stack.Screen name="Search"   component={SearchScreen}   />
      <Stack.Screen name="RecentSearches" component={RecentSearchesScreen} />
      <Stack.Screen name="Profile"  component={ProfileScreen}  />
      <Stack.Screen name="Reels"    component={ReelsScreen}    />
      <Stack.Screen name="Settings" component={SettingsScreen} />
    </Stack.Navigator>
  </NavigationContainer>
);
