import React, {useCallback} from 'react';
import {View, StyleSheet} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import Search from './Search';
import {BottomNavBar} from '../../components/navigation/BottomNavBar';
import {RootStackParamList} from '../../navigation/RootNavigator';
import {RecentSearchItem} from '../../services/searchService';
import {colors} from '../../theme';

export const SearchScreen = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const handleGoBack = useCallback(() => {
    navigation.goBack();
  }, [navigation]);

  const handleOpenRecentSearches = useCallback((recentSearches: RecentSearchItem[]) => {
    navigation.navigate('RecentSearches', {recentSearches});
  }, [navigation]);

  return (
    <View style={styles.root}>
      <Search
        onGoBack={handleGoBack}
        onOpenRecentSearches={handleOpenRecentSearches}
      />
      <BottomNavBar />
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
});
