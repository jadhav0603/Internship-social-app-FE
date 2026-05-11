import {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {useFocusEffect} from '@react-navigation/native';
import {Keyboard} from 'react-native';

import {
  getSearchResults,
  getTrendingSearches as getTrendingSearchesApi,
  RecentSearchItem,
  TrendingSearchItem,
} from '../../services/searchService';
import {
  MIN_SEARCH_QUERY_LENGTH,
  SEARCH_DEBOUNCE_MS,
  SEARCH_MAX_RECENTS,
  SEARCH_PAGE_LIMIT,
  SearchTabKey,
} from './data';
import {
  buildSearchSuggestions,
  createEmptySearchResults,
  createInitialPagination,
  mapSearchResponseToResults,
  mergeSearchResults,
  normalizeSearchKey,
  normalizeSearchQuery,
} from './search.utils';
import {
  clearRecentSearches as clearRecentSearchesStorage,
  loadRecentSearches,
  removeRecentSearch,
  saveRecentSearch,
} from './searchStorage';

const dismissedRecentSearchKeys = new Set<string>();

const getSearchSignature = (query: string, tab: SearchTabKey, page: number) =>
  `${query}::${tab}::${page}`;

const getErrorMessage = (error: unknown) =>
  error instanceof Error ? error.message : 'Something went wrong while searching.';

const filterDismissedRecentSearches = (items: RecentSearchItem[]) =>
  items.filter(item => !dismissedRecentSearchKeys.has(normalizeSearchKey(item.keyword)));

const upsertRecentSearchRecord = (
  keyword: string,
  currentRecentSearches: RecentSearchItem[],
): RecentSearchItem[] => {
  const normalizedKeyword = normalizeSearchQuery(keyword);
  const keywordKey = normalizeSearchKey(normalizedKeyword);

  dismissedRecentSearchKeys.delete(keywordKey);

  return [
    {
      keyword: normalizedKeyword,
      searchedAt: new Date().toISOString(),
    },
    ...currentRecentSearches.filter(item => normalizeSearchKey(item.keyword) !== keywordKey),
  ].slice(0, SEARCH_MAX_RECENTS);
};

type ExecuteSearchOptions = {
  ignoreDuplicate?: boolean;
  page: number;
  persistRecent?: boolean;
  refresh?: boolean;
  searchQuery: string;
  tab: SearchTabKey;
};

type UseSearchControllerOptions = {
  initialRecentSearches?: RecentSearchItem[];
};

export const useSearchController = (options: UseSearchControllerOptions = {}) => {
  const [query, setQuery] = useState('');
  const [activeTab, setActiveTab] = useState<SearchTabKey>('For You');
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [paginationError, setPaginationError] = useState<string | null>(null);
  const [recentSearches, setRecentSearches] = useState<RecentSearchItem[]>(
    filterDismissedRecentSearches(options.initialRecentSearches || []),
  );
  const [trendingSearches, setTrendingSearches] = useState<TrendingSearchItem[]>([]);
  const [results, setResults] = useState(createEmptySearchResults);
  const [pagination, setPagination] = useState(() =>
    createInitialPagination(SEARCH_PAGE_LIMIT),
  );

  const isMountedRef = useRef(true);
  const requestIdRef = useRef(0);
  const lastRequestSignatureRef = useRef('');
  const recentSearchesRef = useRef(recentSearches);
  const executeSearchRef = useRef<((options: ExecuteSearchOptions) => Promise<void>) | null>(
    null,
  );

  const deferredQuery = useDeferredValue(query);
  const normalizedQuery = useMemo(() => normalizeSearchQuery(query), [query]);
  const normalizedDeferredQuery = useMemo(
    () => normalizeSearchQuery(deferredQuery),
    [deferredQuery],
  );
  const hasInputQuery = normalizedQuery.length > 0;
  const canSearch = normalizedQuery.length >= MIN_SEARCH_QUERY_LENGTH;

  useEffect(() => {
    recentSearchesRef.current = recentSearches;
  }, [recentSearches]);

  const applyRecentSearches = useCallback((nextSearches: RecentSearchItem[]) => {
    const filteredRecentSearches = filterDismissedRecentSearches(nextSearches);

    recentSearchesRef.current = filteredRecentSearches;

    if (!isMountedRef.current) {
      return;
    }

    setRecentSearches(filteredRecentSearches);
  }, []);

  const hydrateRecentSearches = useCallback(async () => {
    const localRecentSearches = await loadRecentSearches();
    applyRecentSearches(
      localRecentSearches.map(keyword => ({
        keyword,
        searchedAt: new Date().toISOString(),
      })),
    );
  }, [applyRecentSearches]);

  const hydrateTrendingSearches = useCallback(async () => {
    try {
      const backendTrendingSearches = await getTrendingSearchesApi(10);

      if (!isMountedRef.current) {
        return;
      }

      setTrendingSearches(backendTrendingSearches.slice(0, 5));
    } catch {
      // Preserve the previous trending snapshot on transient failures.
    }
  }, []);

  const hydrateDefaultContent = useCallback(async () => {
    await Promise.allSettled([hydrateRecentSearches(), hydrateTrendingSearches()]);
  }, [hydrateRecentSearches, hydrateTrendingSearches]);

  useEffect(() => {
    void hydrateDefaultContent();

    return () => {
      isMountedRef.current = false;
      requestIdRef.current += 1;
    };
  }, [hydrateDefaultContent]);

  useFocusEffect(
    useCallback(() => {
      void hydrateDefaultContent();
    }, [hydrateDefaultContent]),
  );

  const resetSearchState = useCallback(() => {
    setLoading(false);
    setRefreshing(false);
    setLoadingMore(false);
    setError(null);
    setPaginationError(null);
    setResults(createEmptySearchResults());
    setPagination(createInitialPagination(SEARCH_PAGE_LIMIT));
  }, []);

  const persistRecentSearchLocally = useCallback(async (value: string) => {
    const persistedKeywords = await saveRecentSearch(
      value,
      recentSearchesRef.current.map(item => item.keyword),
    );
    const nextRecentSearches = upsertRecentSearchRecord(
      value,
      persistedKeywords.map(keyword => ({
        keyword,
        searchedAt: new Date().toISOString(),
      })),
    );

    recentSearchesRef.current = nextRecentSearches;

    if (!isMountedRef.current) {
      return;
    }

    setRecentSearches(nextRecentSearches);
  }, []);

  const handleRemoveRecentSearch = useCallback(async (value: string) => {
    const recentSearchKey = normalizeSearchKey(value);
    dismissedRecentSearchKeys.add(recentSearchKey);
    const persistedKeywords = await removeRecentSearch(
      value,
      recentSearchesRef.current.map(item => item.keyword),
    );

    const nextRecentSearches = persistedKeywords.map(keyword => ({
      keyword,
      searchedAt: new Date().toISOString(),
    }));

    recentSearchesRef.current = nextRecentSearches;

    if (!isMountedRef.current) {
      return;
    }

    setRecentSearches(nextRecentSearches);
  }, []);

  const handleClearRecentSearches = useCallback(async () => {
    await clearRecentSearchesStorage();
    dismissedRecentSearchKeys.clear();
    applyRecentSearches([]);
  }, [applyRecentSearches]);

  const handlePersistRecentSearch = useCallback(
    async (value: string) => {
      const normalizedValue = normalizeSearchQuery(value);

      if (normalizedValue.length < MIN_SEARCH_QUERY_LENGTH) {
        return;
      }

      await persistRecentSearchLocally(normalizedValue);
    },
    [persistRecentSearchLocally],
  );

  const executeSearch = useCallback(
    async ({
      ignoreDuplicate = false,
      page,
      persistRecent = false,
      refresh = false,
      searchQuery,
      tab,
    }: ExecuteSearchOptions) => {
      const normalizedValue = normalizeSearchQuery(searchQuery);

      if (normalizedValue.length < MIN_SEARCH_QUERY_LENGTH) {
        resetSearchState();
        lastRequestSignatureRef.current = '';
        return;
      }

      const requestSignature = getSearchSignature(normalizedValue, tab, page);

      if (!ignoreDuplicate && lastRequestSignatureRef.current === requestSignature) {
        return;
      }

      lastRequestSignatureRef.current = requestSignature;
      const requestId = ++requestIdRef.current;

      if (page === 1) {
        setError(null);
        setPaginationError(null);

        if (refresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
          setPagination(createInitialPagination(SEARCH_PAGE_LIMIT));
        }
      } else {
        setLoadingMore(true);
        setPaginationError(null);
      }

      try {
        const response = await getSearchResults({
          query: normalizedValue,
          page,
          limit: SEARCH_PAGE_LIMIT,
          trackSearch: persistRecent,
        });

        if (!isMountedRef.current || requestId !== requestIdRef.current) {
          return;
        }

        const mappedResults = mapSearchResponseToResults(response);
        console.log('[search][frontend] Search results ready for screen.', {
          query: normalizedValue,
          page,
          response,
          accountsCount: mappedResults.accounts.length,
          postsCount: mappedResults.posts.length,
          placesCount: mappedResults.places.length,
          tagsCount: mappedResults.tags.length,
          mappedResults,
        });

        setResults(currentResults =>
          page === 1
            ? mappedResults
            : mergeSearchResults(currentResults, mappedResults),
        );
        setPagination({
          page: response.pagination.page,
          limit: response.pagination.limit,
          hasMore: response.pagination.hasMore,
          total: null,
        });

        if (persistRecent && page === 1) {
          console.log('[search][frontend] Confirmed search save.', {
            query: normalizedValue,
            page,
            tab,
          });
          await persistRecentSearchLocally(normalizedValue);
        }
      } catch (searchError) {
        if (!isMountedRef.current || requestId !== requestIdRef.current) {
          return;
        }

        const nextErrorMessage = getErrorMessage(searchError);

        if (page === 1) {
          if (!refresh) {
            setResults(createEmptySearchResults());
            setPagination(createInitialPagination(SEARCH_PAGE_LIMIT));
          }

          setError(nextErrorMessage);
        } else {
          setPaginationError(nextErrorMessage);
        }
      } finally {
        if (!isMountedRef.current || requestId !== requestIdRef.current) {
          return;
        }

        setLoading(false);
        setRefreshing(false);
        setLoadingMore(false);
      }
    },
    [persistRecentSearchLocally, resetSearchState],
  );

  useEffect(() => {
    executeSearchRef.current = executeSearch;
  }, [executeSearch]);

  useEffect(() => {
    if (!hasInputQuery) {
      resetSearchState();
      lastRequestSignatureRef.current = '';
      return;
    }

    if (!canSearch) {
      requestIdRef.current += 1;
      setLoading(false);
      setLoadingMore(false);
      setRefreshing(false);
      setError(null);
      setPaginationError(null);
      setResults(createEmptySearchResults());
      setPagination(createInitialPagination(SEARCH_PAGE_LIMIT));
      return;
    }

    const debounceTimeout = setTimeout(() => {
      void executeSearchRef.current?.({
        page: 1,
        persistRecent: false,
        searchQuery: normalizedQuery,
        tab: activeTab,
      });
    }, SEARCH_DEBOUNCE_MS);

    return () => clearTimeout(debounceTimeout);
  }, [activeTab, canSearch, hasInputQuery, normalizedQuery, resetSearchState]);

  const runSearchTerm = useCallback(
    (value: string, tab: SearchTabKey = 'For You') => {
      const nextQuery = normalizeSearchQuery(value);

      if (nextQuery.length < MIN_SEARCH_QUERY_LENGTH) {
        return;
      }

      Keyboard.dismiss();
      setQuery(nextQuery);
      setActiveTab(tab);

      void executeSearch({
        ignoreDuplicate: true,
        page: 1,
        persistRecent: true,
        searchQuery: nextQuery,
        tab,
      });
    },
    [executeSearch],
  );

  const handleQueryChange = useCallback((value: string) => {
    setQuery(value);

    if (normalizeSearchQuery(value).length < MIN_SEARCH_QUERY_LENGTH) {
      setActiveTab('For You');
      lastRequestSignatureRef.current = '';
    }
  }, []);

  const handleSearch = useCallback(() => {
    if (!canSearch) {
      return;
    }

    Keyboard.dismiss();

    void executeSearch({
      ignoreDuplicate: true,
      page: 1,
      persistRecent: true,
      searchQuery: normalizedQuery,
      tab: activeTab,
    });
  }, [activeTab, canSearch, executeSearch, normalizedQuery]);

  const handleClear = useCallback(() => {
    requestIdRef.current += 1;
    lastRequestSignatureRef.current = '';
    setQuery('');
    setActiveTab('For You');
    resetSearchState();
  }, [resetSearchState]);

  const handleSelectRecentSearch = useCallback(
    (value: string) => {
      runSearchTerm(value, 'For You');
    },
    [runSearchTerm],
  );

  const handleSelectSuggestion = useCallback(
    (value: string) => {
      runSearchTerm(value, 'For You');
    },
    [runSearchTerm],
  );

  const handleSelectTrendingSearch = useCallback(
    (value: string) => {
      runSearchTerm(value, 'For You');
    },
    [runSearchTerm],
  );

  const handleSelectTab = useCallback((tab: SearchTabKey) => {
    setActiveTab(tab);
  }, []);

  const handleLoadMore = useCallback(() => {
    if (!canSearch || loading || loadingMore || !pagination.hasMore) {
      return;
    }

    void executeSearch({
      page: pagination.page + 1,
      searchQuery: normalizedQuery,
      tab: activeTab,
    });
  }, [
    activeTab,
    canSearch,
    executeSearch,
    loading,
    loadingMore,
    normalizedQuery,
    pagination.hasMore,
    pagination.page,
  ]);

  const handleRetry = useCallback(() => {
    if (!canSearch) {
      return;
    }

    void executeSearch({
      ignoreDuplicate: true,
      page: 1,
      searchQuery: normalizedQuery,
      tab: activeTab,
    });
  }, [activeTab, canSearch, executeSearch, normalizedQuery]);

  const handleRefresh = useCallback(async () => {
    if (loading || loadingMore || refreshing) {
      return;
    }

    if (!canSearch) {
      setRefreshing(true);
      await hydrateDefaultContent();

      if (!isMountedRef.current) {
        return;
      }

      setRefreshing(false);
      return;
    }

    await executeSearch({
      ignoreDuplicate: true,
      page: 1,
      refresh: true,
      searchQuery: normalizedQuery,
      tab: activeTab,
    });
  }, [
    activeTab,
    canSearch,
    executeSearch,
    hydrateDefaultContent,
    loading,
    loadingMore,
    normalizedQuery,
    refreshing,
  ]);

  const handleRetryLoadMore = useCallback(() => {
    if (!canSearch) {
      return;
    }

    void executeSearch({
      ignoreDuplicate: true,
      page: pagination.page + 1,
      searchQuery: normalizedQuery,
      tab: activeTab,
    });
  }, [activeTab, canSearch, executeSearch, normalizedQuery, pagination.page]);

  const suggestions = useMemo(
    () =>
      buildSearchSuggestions({
        query: normalizedDeferredQuery,
        recentSearches,
        results,
        trendingSearches,
      }),
    [normalizedDeferredQuery, recentSearches, results, trendingSearches],
  );

  useEffect(() => {
    console.log('[search][frontend] Search controller state updated.', {
      query,
      activeTab,
      loading,
      refreshing,
      loadingMore,
      error,
      pagination,
      results,
      resultsCount: {
        accounts: results.accounts.length,
        posts: results.posts.length,
        places: results.places.length,
        tags: results.tags.length,
      },
      recentSearchesCount: recentSearches.length,
      suggestionsCount: suggestions.length,
    });
  }, [
    activeTab,
    error,
    loading,
    loadingMore,
    pagination,
    query,
    recentSearches.length,
    refreshing,
    results,
    suggestions.length,
  ]);

  return {
    activeTab,
    canSearch,
    error,
    handleClear,
    handleLoadMore,
    handlePersistRecentSearch,
    handleQueryChange,
    handleClearRecentSearches,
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
  };
};
