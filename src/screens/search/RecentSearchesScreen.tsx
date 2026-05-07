import React, {useCallback} from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';

import {RootStackParamList} from '../../navigation/RootNavigator';
import {colors, Shadows, spacing} from '../../theme';
import {RecentSearchList} from './components/RecentSearchList';
import {useSearchController} from './useSearchController';

export const RecentSearchesScreen = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const {
    handleClearRecentSearches,
    handleRemoveRecentSearch,
    recentSearches,
  } = useSearchController();

  const handleGoBack = useCallback(() => {
    navigation.goBack();
  }, [navigation]);

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <Pressable hitSlop={10} onPress={handleGoBack} style={styles.backButton}>
          <View pointerEvents="none" style={styles.backButtonHalo} />
          <View style={styles.backButtonInner}>
            <View style={styles.backArrowIcon}>
              <View style={styles.backArrowHead} />
              <View style={styles.backArrowShaft} />
            </View>
          </View>
        </Pressable>

        <Text style={styles.title}>Recent Searches</Text>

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
        <View style={styles.card}>
          <RecentSearchList
            items={recentSearches}
            onRemoveItem={handleRemoveRecentSearch}
          />
        </View>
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
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    backgroundColor: colors.background,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.06)',
  },
  backButton: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    overflow: 'hidden',
    ...Shadows.subtle,
  },
  backButtonHalo: {
    position: 'absolute',
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.inputFill,
  },
  backButtonInner: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.inputFill,
    borderWidth: 1,
    borderColor: colors.inputBorder,
  },
  backArrowIcon: {
    width: 16,
    height: 16,
  },
  backArrowHead: {
    position: 'absolute',
    left: 1,
    top: 3,
    width: 8,
    height: 8,
    borderLeftWidth: 2,
    borderBottomWidth: 2,
    borderColor: colors.textPrimary,
    transform: [{rotate: '45deg'}],
  },
  backArrowShaft: {
    position: 'absolute',
    left: 5,
    top: 7,
    width: 10,
    height: 2,
    borderRadius: 999,
    backgroundColor: colors.textPrimary,
  },
  title: {
    flex: 1,
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
  },
  clearAllButton: {
    minWidth: 78,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 999,
    backgroundColor: 'rgba(78, 205, 196, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(78, 205, 196, 0.22)',
  },
  clearAllButtonDisabled: {
    backgroundColor: colors.card,
    borderColor: colors.cardBorder,
  },
  clearAllText: {
    color: colors.accentStrong,
    fontSize: 13,
    fontWeight: '700',
  },
  clearAllTextDisabled: {
    color: colors.textMuted,
  },
  content: {
    padding: spacing.md,
    paddingBottom: spacing.xl,
  },
  card: {
    borderRadius: 24,
    padding: spacing.md,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
});
