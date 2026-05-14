import { type NavigationProp, type ParamListBase } from '@react-navigation/native';
import { StackActions } from '@react-navigation/native';
import { type RootStackParamList } from '../../navigation/RootNavigator';
import { AccountResult, PlaceResult, PostResult, TagResult } from './data';

type SearchNavigationProp = NavigationProp<ParamListBase>;

const buildProfileParams = (account: AccountResult) => ({
  source: 'search' as const,
  userId: account.id,
  firebaseUid: account.firebaseUid,
  displayName: account.name,
  username: account.handle?.replace(/^@/, '') || account.name,
});

const buildPostParams = (post: PostResult) => ({
  source: 'post' as const,
  origin: 'search' as const,
  initialPostId: post.id,
  title: 'Post',
});

const buildSearchResultsParams = (
  source: 'tag' | 'location',
  value: string,
) => ({
  source,
  title: value,
  value,
});

const navigateToRootRoute = <
  TRouteName extends keyof RootStackParamList,
>(
  navigation: SearchNavigationProp,
  routeName: TRouteName,
  params: RootStackParamList[TRouteName],
) => {
  const parentNavigation = navigation.getParent<NavigationProp<RootStackParamList>>();
  const targetNavigation = parentNavigation || navigation;

  (targetNavigation as any).navigate(routeName, params);
};

export const createSearchResultActionMapper = (
  navigation: SearchNavigationProp,
) => ({
  onPressAccount: (account: AccountResult) => {
    navigateToRootRoute(navigation, 'UserProfile', buildProfileParams(account));
  },
  onPressPlace: (place: PlaceResult) => {
    navigateToRootRoute(
      navigation,
      'SearchResults',
      buildSearchResultsParams('location', place.name),
    );
  },
  onPressPost: (post: PostResult) => {
    navigateToRootRoute(navigation, 'Posts', buildPostParams(post));
  },
  onPressTag: (tag: TagResult) => {
    navigateToRootRoute(
      navigation,
      'SearchResults',
      buildSearchResultsParams('tag', tag.tag),
    );
  },
});
