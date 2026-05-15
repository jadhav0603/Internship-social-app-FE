import React, {useCallback, useState} from 'react';
import {StatusBar, View, StyleSheet} from 'react-native';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {BottomTabNavigationProp} from '@react-navigation/bottom-tabs';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import Search from './Search';
import {AppTabParamList, RootStackParamList} from '../../navigation/RootNavigator';
import {RecentSearchItem} from '../../services/searchService';
import {useTheme} from '../../context/ThemeContext';
import {colors} from '../../theme';
import {createSearchResultActionMapper} from './searchResultActions';
import {consumePendingRecentSearchSelection} from './recentSearchSelection';
import {ExploreItem} from './explore.types';

export const SearchScreen = () => {
  const {isDarkMode, themeMode} = useTheme();
  const navigation = useNavigation<BottomTabNavigationProp<AppTabParamList, 'Search'>>();
  const rootNavigation =
    navigation.getParent<NativeStackNavigationProp<RootStackParamList>>();
  const [selectedRecentSearch, setSelectedRecentSearch] = useState('');
  const resultActions = React.useMemo(
    () => createSearchResultActionMapper(navigation),
    [navigation],
  );
  const navigateToRootRoute = useCallback(
    <
      TRouteName extends keyof RootStackParamList,
    >(
      routeName: TRouteName,
      params: RootStackParamList[TRouteName],
    ) => {
      const targetNavigation = rootNavigation || navigation;

      (targetNavigation as any).navigate(routeName, params);
    },
    [navigation, rootNavigation],
  );

  const handleGoBack = useCallback(() => {
    if (rootNavigation?.canGoBack()) {
      rootNavigation.goBack();
    }
  }, [rootNavigation]);

  const handleOpenRecentSearches = useCallback((recentSearches: RecentSearchItem[]) => {
    navigateToRootRoute('RecentSearches', {recentSearches});
  }, [navigateToRootRoute]);

  const handleSelectedRecentSearchHandled = useCallback(() => {
    setSelectedRecentSearch('');
  }, []);

  const handleOpenExplorePost = useCallback(
    (item: ExploreItem) => {
      const postId = item.post?.id || item.contentId;

      if (!postId) {
        return;
      }

      navigateToRootRoute('Posts', {
        source: 'post',
        origin: 'search',
        initialPostId: postId,
        title: 'Post',
      });
    },
    [navigateToRootRoute],
  );

  const handleOpenExploreReel = useCallback(
    (item: ExploreItem) => {
      const reelId = item.reel?.id || item.contentId;

      if (!reelId) {
        return;
      }

      navigateToRootRoute('MainTabs', {
        screen: 'Reels',
        params: {
          focusReelId: reelId,
        },
      });
    },
    [navigateToRootRoute],
  );

  useFocusEffect(
    useCallback(() => {
      const pendingSelectedRecentSearch = consumePendingRecentSearchSelection();

      if (pendingSelectedRecentSearch) {
        setSelectedRecentSearch(pendingSelectedRecentSearch);
      }
    }, []),
  );

  return (
    <View key={themeMode} style={styles.root}>
      <StatusBar
        translucent
        backgroundColor="transparent"
        barStyle={isDarkMode ? 'light-content' : 'dark-content'}
      />
      <Search
        canGoBackToParent={Boolean(rootNavigation?.canGoBack())}
        onGoBack={handleGoBack}
        onOpenRecentSearches={handleOpenRecentSearches}
        onPressAccount={resultActions.onPressAccount}
        onPressExplorePost={handleOpenExplorePost}
        onPressExploreReel={handleOpenExploreReel}
        onPressPlace={resultActions.onPressPlace}
        onPressPost={resultActions.onPressPost}
        onPressTag={resultActions.onPressTag}
        onSelectedRecentSearchHandled={handleSelectedRecentSearchHandled}
        selectedRecentSearch={selectedRecentSearch}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
});
