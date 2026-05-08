import React from 'react';
import {NavigationContainer} from '@react-navigation/native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {HomeScreen} from '../screens/home/HomeScreen';
import {SearchScreen} from '../screens/search/SearchScreen';
import {RecentSearchesScreen} from '../screens/search/RecentSearchesScreen';
import {ProfileScreen} from '../screens/profile/ProfileScreen';
import {ReelsScreen} from '../screens/reels/ReelsScreen';
import {SettingsScreen} from '../screens/settings/SettingsScreen';
import ChatMessagingScreen from '../screens/chatmessaging/ChatMessagingScreen';
import {Colors} from '../theme';
import { CreatePostScreen } from '../screens/createPost/CreatePostScreen';
import {RecentSearchItem} from '../services/searchService';

export type RootStackParamList = {
  Home: undefined;
  Search: undefined;
  RecentSearches: {recentSearches?: RecentSearchItem[]} | undefined;
  Profile: undefined;
  Reels: undefined;
  Settings: undefined;
  Messenger: undefined;
  CreatePost: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

type RootNavigatorProps = {
  onSignOut: () => Promise<void>;
};

export const RootNavigator: React.FC<RootNavigatorProps> = ({onSignOut}) => (
  <NavigationContainer>
    <Stack.Navigator
      initialRouteName="Home"
      screenOptions={{
        headerShown: false,
        animation: 'fade',
        contentStyle: {backgroundColor: Colors.bg.primary},
      }}>
      <Stack.Screen name="Home">
        {() => <HomeScreen onSignOut={onSignOut} />}
      </Stack.Screen>
      <Stack.Screen name="Search" component={SearchScreen} />
      <Stack.Screen
        name="RecentSearches"
        component={RecentSearchesScreen}
        options={{animation: 'slide_from_right'}}
      />
      <Stack.Screen name="Profile" component={ProfileScreen} />
      <Stack.Screen name="Reels" component={ReelsScreen} />
      <Stack.Screen name="Settings" component={SettingsScreen} />
      <Stack.Screen
        name="Messenger"
        component={ChatMessagingScreen}
        options={{animation: 'slide_from_right'}}
      />
      <Stack.Screen
        name="CreatePost"
        component={CreatePostScreen}
        options={{
          presentation: 'transparentModal',
          animation: 'fade_from_bottom',
          contentStyle: { backgroundColor: 'transparent' },
        }}
      />
    </Stack.Navigator>
  </NavigationContainer>
);

