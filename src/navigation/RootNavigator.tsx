// ─────────────────────────────────────────────
//  RootNavigator — App navigation structure
// ─────────────────────────────────────────────
import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { HomeScreen }    from '../screens/home/HomeScreen';
import { SearchScreen }  from '../screens/search/SearchScreen';
import { ProfileScreen } from '../screens/profile/ProfileScreen';
import { EditProfileScreen } from '../screens/profile/EditProfileScreen';
import { ReelsScreen }   from '../screens/reels/ReelsScreen';
import { SettingsScreen } from '../screens/settings/SettingsScreen';
import { CreatePostScreen } from '../screens/createPost/CreatePostScreen';

export type RootStackParamList = {
  Home:     undefined;
  Search:   undefined;
  Profile:  undefined;
  EditProfile: undefined;
  Reels:    undefined;
  Settings: undefined;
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
      screenOptions={{ headerShown: false, animation: 'none' }}
    >
      <Stack.Screen name="Home">
        {() => <HomeScreen onSignOut={onSignOut} />}
      </Stack.Screen>
      <Stack.Screen name="Search"   component={SearchScreen}   />
      <Stack.Screen name="Profile">
        {() => <ProfileScreen onSignOut={onSignOut} />}
      </Stack.Screen>
      <Stack.Screen name="EditProfile" component={EditProfileScreen} />
      <Stack.Screen name="Reels"    component={ReelsScreen}    />
      <Stack.Screen name="Settings" component={SettingsScreen} />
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
