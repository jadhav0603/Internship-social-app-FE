import React, {useCallback} from 'react';
import {StatusBar, View, StyleSheet} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import Search from './Search';
import {RootStackParamList} from '../../navigation/RootNavigator';
import {RecentSearchItem} from '../../services/searchService';
import {useTheme} from '../../context/ThemeContext';
import {colors} from '../../theme';
import {createSearchResultActionMapper} from './searchResultActions';

export const SearchScreen = () => {
  const {isDarkMode, themeMode} = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const resultActions = React.useMemo(
    () => createSearchResultActionMapper(navigation),
    [navigation],
  );

  const handleGoBack = useCallback(() => {
    navigation.goBack();
  }, [navigation]);

  const handleOpenRecentSearches = useCallback((recentSearches: RecentSearchItem[]) => {
    navigation.navigate('RecentSearches', {recentSearches});
  }, [navigation]);

  return (
    <View key={themeMode} style={styles.root}>
      <StatusBar
        translucent
        backgroundColor="transparent"
        barStyle={isDarkMode ? 'light-content' : 'dark-content'}
      />
      <Search
        onGoBack={handleGoBack}
        onOpenRecentSearches={handleOpenRecentSearches}
        onPressAccount={resultActions.onPressAccount}
        onPressPlace={resultActions.onPressPlace}
        onPressPost={resultActions.onPressPost}
        onPressTag={resultActions.onPressTag}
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
