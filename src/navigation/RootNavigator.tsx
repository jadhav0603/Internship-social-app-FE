import React from 'react';
import {
  type InitialState,
  NavigationContainer,
  createNavigationContainerRef,
  type NavigatorScreenParams,
} from '@react-navigation/native';
import {
  createBottomTabNavigator,
  type BottomTabBarProps,
} from '@react-navigation/bottom-tabs';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {HomeScreen} from '../screens/home/HomeScreen';
import {SearchScreen} from '../screens/search/SearchScreen';
import {RecentSearchesScreen} from '../screens/search/RecentSearchesScreen';
import {ProfileScreen} from '../screens/profile/ProfileScreen';
import {EditProfileScreen} from '../screens/profile/EditProfileScreen';
import {FriendsListScreen} from '../screens/profile/FriendsListScreen';
import {PostsScreen} from '../screens/profile/PostsScreen';
import {CropImageScreen} from '../screens/profile/CropImageScreen';
import {SearchResultsListingScreen} from '../screens/search/SearchResultsListingScreen';
import {ReelsScreen} from '../screens/reels/ReelsScreen';
import ChatMessagingScreen from '../screens/chatmessaging/ChatMessagingScreen';
import {CreatePostScreen} from '../screens/createPost/CreatePostScreen';
import {BottomNavBar} from '../components/navigation/BottomNavBar';
import {RecentSearchItem} from '../services/searchService';
import {SettingsNavigator, type SettingsStackParamList} from './SettingsNavigator';
import {NotificationScreen} from '../screens/notifications/NotificationScreen';
import {ChatMessageToast} from '../components/chat/ChatMessageToast';
import {useTheme} from '../context/ThemeContext';
import {
  type PostsRouteParams,
  type ProfileRouteParams,
  type SearchResultsRouteParams,
  type FriendsListRouteParams,
} from './routeParams';

export type RootStackParamList = {
  MainTabs: {
    screen?: keyof AppTabParamList;
    params?: any;
  } | undefined;
  Profile: undefined;
  UserProfile: ProfileRouteParams;
  FriendsList: FriendsListRouteParams;
  Posts: PostsRouteParams;
  SearchResults: SearchResultsRouteParams;
  Settings: NavigatorScreenParams<SettingsStackParamList> | undefined;
  Messenger:
    | {
        conversationId?: string;
        participantUserId?: string;
        participantDisplayName?: string;
      }
    | undefined;
  CreatePost: undefined;
  EditProfile: undefined;
  CropImage: {requestId: string};
  Notifications: undefined;
  RecentSearches:
    | {recentSearches?: RecentSearchItem[]}
    | undefined;
};

export type AppTabParamList = {
  Home: {sharedPostId?: string} | undefined;
  Search: undefined;
  Profile: undefined;
  Reels: {focusReelId?: string} | undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<AppTabParamList>();

export const navigationRef = createNavigationContainerRef<RootStackParamList>();

let pendingPostNavigation: PostsRouteParams | null = null;
let pendingMessengerNavigation: RootStackParamList['Messenger'] | null = null;

const flushPendingNavigation = () => {
  if (!pendingPostNavigation || !navigationRef.isReady()) {
    if (pendingMessengerNavigation && navigationRef.isReady()) {
      navigationRef.navigate('Messenger', pendingMessengerNavigation);
      pendingMessengerNavigation = null;
    }
    return;
  }

  navigationRef.navigate('Posts', pendingPostNavigation);
  pendingPostNavigation = null;

  if (pendingMessengerNavigation && navigationRef.isReady()) {
    navigationRef.navigate('Messenger', pendingMessengerNavigation);
    pendingMessengerNavigation = null;
  }
};

export const navigateToPostComment = ({
  postId,
  commentId,
  title = 'Post',
}: {
  postId?: string;
  commentId?: string;
  title?: string;
}) => {
  if (!postId) {
    return;
  }

  const params: PostsRouteParams = {
    source: 'post',
    initialPostId: postId,
    initialCommentId: commentId,
    title,
  };

  if (navigationRef.isReady()) {
    navigationRef.navigate('Posts', params);
    return;
  }

  pendingPostNavigation = params;
};

export const navigateToMessenger = (
  params: RootStackParamList['Messenger'],
) => {
  if (navigationRef.isReady()) {
    navigationRef.navigate('Messenger', params);
    return;
  }

  pendingMessengerNavigation = params;
};

export const navigateFromNotificationPayload = (
  data?: Record<string, string | object> | null,
) => {
  if (!data) {
    return;
  }

  const type = typeof data.type === 'string' ? data.type : undefined;

  if (type === 'comment_mention' || type === 'comment_reply' || type === 'comment_like') {
    navigateToPostComment({
      postId: typeof data.postId === 'string' ? data.postId : undefined,
      commentId:
        typeof data.replyId === 'string'
          ? data.replyId
          : typeof data.commentId === 'string'
            ? data.commentId
            : typeof data.targetId === 'string'
              ? data.targetId
              : typeof data.topLevelCommentId === 'string'
                ? data.topLevelCommentId
                : undefined,
    });
    return;
  }

  if (type === 'post_like') {
    navigateToPostComment({
      postId: typeof data.postId === 'string' ? data.postId : undefined,
    });
    return;
  }

  if (type === 'chat_message') {
    navigateToMessenger({
      conversationId:
        typeof data.conversationId === 'string' ? data.conversationId : undefined,
      participantUserId:
        typeof data.senderId === 'string' ? data.senderId : undefined,
      participantDisplayName:
        typeof data.senderDisplayName === 'string'
          ? data.senderDisplayName
          : typeof data.senderEmail === 'string'
            ? data.senderEmail
            : undefined,
    });
  }
};

type RootNavigatorProps = {
  initialNavigationState?: InitialState;
  onSignOut: () => Promise<void>;
  onNavigationStateChange?: (state: InitialState | undefined) => void;
};

const SignOutContext = React.createContext<RootNavigatorProps['onSignOut'] | null>(
  null,
);

const useSignOutAction = () => {
  const onSignOut = React.useContext(SignOutContext);

  if (!onSignOut) {
    throw new Error('SignOutContext is not available.');
  }

  return onSignOut;
};

const ProfileRouteScreen: React.FC = () => {
  const onSignOut = useSignOutAction();

  return <ProfileScreen onSignOut={onSignOut} />;
};

const renderBottomNavBar = (props: BottomTabBarProps) => (
  props.state.routes[props.state.index]?.name === 'Reels' ? null : <BottomNavBar {...props} />
);

const MainTabs: React.FC = () => {
  const {isDarkMode} = useTheme();
  const sceneBackgroundColor = isDarkMode ? '#0D0D0F' : '#FFFFFF';

  return (
    <Tab.Navigator
      initialRouteName="Home"
      screenOptions={{
        headerShown: false,
        lazy: true,
        freezeOnBlur: true,
        animation: 'none',
        sceneStyle: {backgroundColor: sceneBackgroundColor},
      }}
      tabBar={renderBottomNavBar}>
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Search" component={SearchScreen} />
      <Tab.Screen name="Reels" component={ReelsScreen} />
      <Tab.Screen name="Profile" component={ProfileRouteScreen} />
    </Tab.Navigator>
  );
};

export const RootNavigator: React.FC<RootNavigatorProps> = ({
  initialNavigationState,
  onSignOut,
  onNavigationStateChange,
}) => {
  const {isDarkMode} = useTheme();
  const contentBackgroundColor = isDarkMode ? '#0D0D0F' : '#FFFFFF';

  return (
    <SignOutContext.Provider value={onSignOut}>
      <>
        <NavigationContainer
          initialState={initialNavigationState}
          ref={navigationRef}
          onReady={flushPendingNavigation}
          onStateChange={onNavigationStateChange}>
          <Stack.Navigator
            initialRouteName="MainTabs"
            screenOptions={{
              headerShown: false,
              animation: 'default',
              contentStyle: {backgroundColor: contentBackgroundColor},
            }}>
            <Stack.Screen name="MainTabs" component={MainTabs} />
            <Stack.Screen name="Profile" component={ProfileRouteScreen} />
            <Stack.Screen name="UserProfile" component={ProfileRouteScreen} />
            <Stack.Screen
              name="EditProfile"
              component={EditProfileScreen}
            />
            <Stack.Screen
              name="CropImage"
              component={CropImageScreen}
              options={{
                presentation: 'transparentModal',
                animation: 'none',
                contentStyle: {backgroundColor: 'transparent'},
              }}
            />
            <Stack.Screen
              name="FriendsList"
              component={FriendsListScreen}
              options={{
                animation: 'slide_from_right',
              }}
            />
            <Stack.Screen
              name="Posts"
              component={PostsScreen}
            />
            <Stack.Screen
              name="SearchResults"
              component={SearchResultsListingScreen}
            />
            <Stack.Screen
              name="Settings"
              options={{animation: 'slide_from_right'}}>
              {() => <SettingsNavigator onSignOut={onSignOut} />}
            </Stack.Screen>
            <Stack.Screen
              name="RecentSearches"
              component={RecentSearchesScreen}
              options={{animation: 'slide_from_right'}}
            />
            <Stack.Screen
              name="Messenger"
              component={ChatMessagingScreen}
              options={{animation: 'slide_from_right'}}
            />
            <Stack.Screen
              name="Notifications"
              component={NotificationScreen}
              options={{animation: 'slide_from_right'}}
            />
            <Stack.Screen
              name="CreatePost"
              component={CreatePostScreen}
              options={{
                presentation: 'transparentModal',
                animation: 'fade_from_bottom',
                contentStyle: {backgroundColor: 'transparent'},
              }}
            />
          </Stack.Navigator>
        </NavigationContainer>
        <ChatMessageToast />
      </>
    </SignOutContext.Provider>
  );
};
