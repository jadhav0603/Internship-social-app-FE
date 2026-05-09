import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  ActivityIndicator,
  Animated,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  RefreshControl,
  Text,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {FlashList} from '@shopify/flash-list';

import SearchHeader from './components/SearchHeader';
import SearchLoadingState from './components/SearchSkeleton';
import SearchTabs from './components/SearchTabs';
import {
  DefaultSearchContent,
  SearchResultsContent,
  SearchSuggestionsContent,
} from './components/SearchSections';
import {RecentSearchItem} from '../../services/searchService';
import {colors} from '../../theme';
import {useSearchController} from './useSearchController';
import {AccountResult, PlaceResult, PostResult, TagResult} from './data';

import styles from './search.style';

type SearchProps = {
  onGoBack: () => void;
  onOpenRecentSearches: (recentSearches: RecentSearchItem[]) => void;
  onPressAccount: (account: AccountResult) => void;
  onPressPlace: (place: PlaceResult) => void;
  onPressPost: (post: PostResult) => void;
  onPressTag: (tag: TagResult) => void;
};

type SearchListItem = {
  id: string;
  type: 'content' | 'default' | 'suggestions';
};

const Search = ({
  onGoBack,
  onOpenRecentSearches,
  onPressAccount,
  onPressPlace,
  onPressPost,
  onPressTag,
}: SearchProps) => {
  const [isInputFocused, setIsInputFocused] = useState(false);
  const {
    activeTab,
    canSearch,
    error,
    handleClear,
    handleLoadMore,
    handleQueryChange,
    handleRefresh,
    handleRemoveRecentSearch,
    handleRetry,
    handleRetryLoadMore,
    handleSearch,
    handleSelectRecentSearch,
    handleSelectSuggestion,
    handleSelectTab,
    handleSelectTrendingSearch,
    hasInputQuery,
    loading,
    loadingMore,
    pagination,
    paginationError,
    query,
    recentSearches,
    refreshing,
    results,
    suggestions,
    trendingSearches,
  } = useSearchController();

  const scrollY = useRef(new Animated.Value(0)).current;

  const listData = useMemo<SearchListItem[]>(() => {
    if (!canSearch) {
      return hasInputQuery && suggestions.length > 0
        ? [
            {id: 'suggestions', type: 'suggestions'},
            {id: 'default', type: 'default'},
          ]
        : [{id: 'default', type: 'default'}];
    }

    const items: SearchListItem[] = [];

    if (suggestions.length > 0) {
      items.push({id: 'suggestions', type: 'suggestions'});
    }

    items.push({id: 'content', type: 'content'});

    return items;
  }, [canSearch, hasInputQuery, suggestions.length]);

  useEffect(() => {
    console.log('[search][frontend] Search screen render snapshot.', {
      query,
      activeTab,
      canSearch,
      hasInputQuery,
      loading,
      loadingMore,
      refreshing,
      error,
      pagination,
      listDataLength: listData.length,
      listData,
      suggestionsCount: suggestions.length,
      resultsCount: {
        accounts: results.accounts.length,
        posts: results.posts.length,
        places: results.places.length,
        tags: results.tags.length,
      },
      results,
    });
  }, [
    activeTab,
    canSearch,
    error,
    hasInputQuery,
    listData,
    loading,
    loadingMore,
    pagination,
    query,
    refreshing,
    results,
    suggestions.length,
  ]);

  const headerBackdropOpacity = scrollY.interpolate({
    inputRange: [0, 56, 140],
    outputRange: [0, 0.35, 1],
    extrapolate: 'clamp',
  });

  const headerTranslateY = scrollY.interpolate({
    inputRange: [0, 120],
    outputRange: [0, -6],
    extrapolate: 'clamp',
  });

  const onScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      scrollY.setValue(event.nativeEvent.contentOffset.y);
    },
    [scrollY],
  );

  const renderFooter = useCallback(() => {
    if (!canSearch) {
      return null;
    }

    if (loadingMore) {
      return (
        <View style={styles.footerCard}>
          <ActivityIndicator color="#F4F7FB" />
          <Text style={styles.footerText}>Loading more results...</Text>
        </View>
      );
    }

    if (paginationError) {
      return (
        <Pressable onPress={handleRetryLoadMore} style={styles.footerCard}>
          <Text style={styles.footerText}>{paginationError}</Text>
          <Text style={styles.footerAction}>Tap to retry</Text>
        </Pressable>
      );
    }

    if (pagination.hasMore) {
      return <View style={styles.footerSpacer} />;
    }

    return <View style={styles.footerInset} />;
  }, [
    canSearch,
    handleRetryLoadMore,
    loadingMore,
    pagination.hasMore,
    paginationError,
  ]);

  const renderItem = useCallback(
    ({item}: {item: SearchListItem}) => {
      console.log('[search][frontend] FlashList renderItem payload.', {
        item,
        query,
        activeTab,
        loading,
        canSearch,
      });

      if (item.type === 'suggestions') {
        return (
          <SearchSuggestionsContent
            onSelectSuggestion={handleSelectSuggestion}
            query={query}
            suggestions={suggestions}
          />
        );
      }

      if (item.type === 'content') {
        return loading ? (
          <SearchLoadingState compact={activeTab === 'Posts'} />
        ) : (
          <SearchResultsContent
            activeTab={activeTab}
            canSearch={canSearch}
            error={error}
            onPressAccount={onPressAccount}
            onPressPlace={onPressPlace}
            onPressPost={onPressPost}
            onPressTag={onPressTag}
            onRetry={handleRetry}
            query={query}
            results={results}
          />
        );
      }

      return (
        <DefaultSearchContent
          onOpenRecentSearches={() => onOpenRecentSearches(recentSearches)}
          onRemoveRecentSearch={handleRemoveRecentSearch}
          onSelectRecentSearch={handleSelectRecentSearch}
          onSelectTrendingSearch={handleSelectTrendingSearch}
          recentSearches={recentSearches}
          trendingSearches={trendingSearches}
        />
      );
    },
    [
      activeTab,
      canSearch,
      error,
      handleRemoveRecentSearch,
      handleRetry,
      handleSelectRecentSearch,
      handleSelectSuggestion,
      handleSelectTrendingSearch,
      loading,
      onOpenRecentSearches,
      query,
      recentSearches,
      results,
      suggestions,
      trendingSearches,
      onPressAccount,
      onPressPlace,
      onPressPost,
      onPressTag,
    ],
  );

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.headerShell}>
        <Animated.View
          pointerEvents="none"
          style={[styles.headerBackdrop, {opacity: headerBackdropOpacity}]}
        />
        <Animated.View style={{transform: [{translateY: headerTranslateY}]}}>
          <SearchHeader
            onChangeQuery={handleQueryChange}
            onClearQuery={handleClear}
            onFocus={() => setIsInputFocused(true)}
            onGoBack={onGoBack}
            onBlur={() => setIsInputFocused(false)}
            onSearch={handleSearch}
            isInputFocused={isInputFocused}
            query={query}
          />
        </Animated.View>
        {canSearch ? (
          <SearchTabs activeTab={activeTab} onSelectTab={handleSelectTab} />
        ) : null}
      </View>

      <FlashList
        contentContainerStyle={styles.listContent}
        data={listData}
        decelerationRate="fast"
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        keyExtractor={item => `search-section-${item.type}-${item.id}`}
        ListFooterComponent={renderFooter}
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.35}
        onScroll={onScroll}
        refreshControl={
          <RefreshControl
            colors={[colors.accentStrong]}
            onRefresh={handleRefresh}
            progressBackgroundColor={colors.background}
            refreshing={refreshing}
            tintColor={colors.accentStrong}
          />
        }
        renderItem={renderItem}
        removeClippedSubviews
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
};

export default Search;
