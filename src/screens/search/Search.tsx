import {FlashList} from '@shopify/flash-list';
import React, {useCallback, useMemo, useRef, useState} from 'react';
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

import SearchHeader from './components/SearchHeader';
import SearchLoadingState from './components/SearchSkeleton';
import SearchTabs from './components/SearchTabs';
import {
  DefaultSearchContent,
  SearchResultsContent,
  SearchSuggestionsContent,
} from './components/SearchSections';
import {colors} from '../../theme';
import {useSearchController} from './useSearchController';

import styles from './search.style';

type SearchProps = {
  onGoBack: () => void;
  onOpenRecentSearches: () => void;
};

type SearchListItem = {
  id: string;
  type: 'content' | 'default' | 'suggestions';
};

const Search = ({onGoBack, onOpenRecentSearches}: SearchProps) => {
  const [isInputFocused, setIsInputFocused] = useState(false);
  const {
    activeTab,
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
    hasQuery,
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
    if (!hasQuery) {
      return [{id: 'default', type: 'default'}];
    }

    const items: SearchListItem[] = [];

    if (suggestions.length > 0) {
      items.push({id: 'suggestions', type: 'suggestions'});
    }

    items.push({id: 'content', type: 'content'});

    return items;
  }, [hasQuery, suggestions.length]);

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
    if (!hasQuery) {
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
    handleRetryLoadMore,
    hasQuery,
    loadingMore,
    pagination.hasMore,
    paginationError,
  ]);

  const renderItem = useCallback(
    ({item}: {item: SearchListItem}) => {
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
            error={error}
            onRetry={handleRetry}
            query={query}
            results={results}
          />
        );
      }

      return (
        <DefaultSearchContent
          onOpenRecentSearches={onOpenRecentSearches}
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
    ],
  );

  const getItemType = useCallback((item: SearchListItem) => item.type, []);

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
        {hasQuery ? (
          <SearchTabs activeTab={activeTab} onSelectTab={handleSelectTab} />
        ) : null}
      </View>

      <FlashList
        contentContainerStyle={styles.listContent}
        data={listData}
        decelerationRate="fast"
        drawDistance={320}
        getItemType={getItemType}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        keyExtractor={item => item.id}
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
