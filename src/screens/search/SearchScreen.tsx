import React, {useCallback, useState} from 'react';
import {View, StyleSheet} from 'react-native';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {BottomTabNavigationProp} from '@react-navigation/bottom-tabs';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import Search from './Search';
import {AppTabParamList, RootStackParamList} from '../../navigation/RootNavigator';
import {RecentSearchItem} from '../../services/searchService';
import {colors} from '../../theme';
import {createSearchResultActionMapper} from './searchResultActions';
import {consumePendingRecentSearchSelection} from './recentSearchSelection';

export const SearchScreen = () => {
  const navigation = useNavigation<BottomTabNavigationProp<AppTabParamList, 'Search'>>();
  const rootNavigation =
    navigation.getParent<NativeStackNavigationProp<RootStackParamList>>();
  const [selectedRecentSearch, setSelectedRecentSearch] = useState('');
  const resultActions = React.useMemo(
    () => createSearchResultActionMapper(navigation),
    [navigation],
  );

  const handleGoBack = useCallback(() => {
    rootNavigation?.goBack();
  }, [rootNavigation]);

  const handleOpenRecentSearches = useCallback((recentSearches: RecentSearchItem[]) => {
    rootNavigation?.navigate('RecentSearches', {recentSearches});
  }, [rootNavigation]);

  const handleSelectedRecentSearchHandled = useCallback(() => {
    setSelectedRecentSearch('');
  }, []);

  useFocusEffect(
    useCallback(() => {
      const pendingSelectedRecentSearch = consumePendingRecentSearchSelection();

      if (pendingSelectedRecentSearch) {
        setSelectedRecentSearch(pendingSelectedRecentSearch);
      }
    }, []),
  );

  return (
    <View style={styles.root}>
      <Search
        onGoBack={handleGoBack}
        onOpenRecentSearches={handleOpenRecentSearches}
        onPressAccount={resultActions.onPressAccount}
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
