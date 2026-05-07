// ─────────────────────────────────────────────
//  RootNavigator — App navigation structure
// ─────────────────────────────────────────────
import React from 'react';
import { NavigationContainer, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { HomeScreen }    from '../screens/home/HomeScreen';
import { SearchScreen }  from '../screens/search/SearchScreen';
import { ProfileScreen } from '../screens/profile/ProfileScreen';
import { ReelsScreen }   from '../screens/reels/ReelsScreen';
import { SettingsScreen } from '../screens/settings/SettingsScreen';

export type RootStackParamList = {
  Home:     undefined;
  Search:   undefined;
  Profile:  undefined;
  Reels:    undefined;
  Settings: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

type RootNavigatorProps = {
  onSignOut: () => Promise<void>;
};

export const RootNavigator: React.FC<RootNavigatorProps> = ({onSignOut}) => {
  // Stabilize the render function to prevent unnecessary unmounting of the Home screen
  const renderHome = React.useCallback((props: any) => <HomeScreen {...props} onSignOut={onSignOut} />, [onSignOut]);

  return (
    <NavigationContainer theme={DarkTheme}>
      <Stack.Navigator
        initialRouteName="Home"
        screenOptions={{ 
          headerShown: false, 
          animation: 'fade',
          contentStyle: { backgroundColor: '#0D0D0F' },
          freezeOnBlur: true,
        }}
      >
        <Stack.Screen name="Home" children={renderHome} />
        <Stack.Screen name="Search"   component={SearchScreen}   />
        <Stack.Screen name="Profile"  component={ProfileScreen}  />
        <Stack.Screen name="Reels"    component={ReelsScreen}    />
        <Stack.Screen name="Settings" component={SettingsScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
};
