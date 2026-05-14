import React, {useCallback} from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {RouteProp, useNavigation, useRoute} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';

import {RootStackParamList} from '../../navigation/RootNavigator';
import {colors, spacing} from '../../theme';
import {RecentSearchList} from './components/RecentSearchList';
import {setPendingRecentSearchSelection} from './recentSearchSelection';
import {useSearchController} from './useSearchController';

export const RecentSearchesScreen = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'RecentSearches'>>();
  const {
    handleClearRecentSearches,
    handleRemoveRecentSearch,
    recentSearches,
  } = useSearchController({
    initialRecentSearches: route.params?.recentSearches,
  });

  const handleGoBack = useCallback(() => {
    navigation.goBack();
  }, [navigation]);

  const handleSelectRecentSearch = useCallback(
    (value: string) => {
      setPendingRecentSearchSelection(value);
      navigation.goBack();
    },
    [navigation],
  );

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <Pressable hitSlop={10} onPress={handleGoBack} style={styles.backButton}>
          <View style={styles.backArrowIcon}>
            <View style={styles.backArrowHead} />
            <View style={styles.backArrowShaft} />
          </View>
        </Pressable>

        <Text style={styles.title}>Recent searches</Text>

        <Pressable
          disabled={recentSearches.length === 0}
          hitSlop={10}
          onPress={handleClearRecentSearches}
          style={[
            styles.clearAllButton,
            recentSearches.length === 0 ? styles.clearAllButtonDisabled : null,
          ]}>
          <Text
            style={[
              styles.clearAllText,
              recentSearches.length === 0 ? styles.clearAllTextDisabled : null,
            ]}>
            Clear All
          </Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        <RecentSearchList
          items={recentSearches}
          onRemoveItem={handleRemoveRecentSearch}
          onSelectItem={handleSelectRecentSearch}
        />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
    paddingBottom: spacing.md,
    backgroundColor: colors.background,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.06)',
  },
  backButton: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  backArrowIcon: {
    width: 18,
    height: 18,
  },
  backArrowHead: {
    position: 'absolute',
    left: 2,
    top: 2,
    width: 13,
    height: 13,
    borderLeftWidth: 2.4,
    borderBottomWidth: 2.4,
    borderColor: colors.textPrimary,
    transform: [{rotate: '45deg'}],
  },
  backArrowShaft: {
    display: 'none',
  },
  title: {
    flex: 1,
    color: colors.textPrimary,
    fontSize: 19,
    fontWeight: '800',
    textAlign: 'center',
  },
  clearAllButton: {
    minWidth: 82,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xs,
    backgroundColor: 'transparent',
  },
  clearAllButtonDisabled: {
    backgroundColor: 'transparent',
  },
  clearAllText: {
    color: '#6C7BFF',
    fontSize: 15,
    fontWeight: '700',
  },
  clearAllTextDisabled: {
    color: colors.textMuted,
  },
  content: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
  },
});
