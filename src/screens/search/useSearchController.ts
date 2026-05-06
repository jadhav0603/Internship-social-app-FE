import {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {Keyboard} from 'react-native';

import {searchContent} from '../../services/search';
import {
  SEARCH_DEBOUNCE_MS,
  SEARCH_PAGE_LIMIT,
  SearchTabKey,
  searchTabApiTypeMap,
  trendingSearches as defaultTrendingSearches,
} from './data';
import {loadRecentSearches, saveRecentSearch} from './searchStorage';
import {
  buildSearchSuggestions,
  createEmptySearchResults,
  createInitialPagination,
  mergeSearchResults,
  normalizeSearchQuery,
} from './search.utils';

const getSearchSignature = (query: string, tab: SearchTabKey, page: number) =>
  `${query}::${tab}::${page}`;

const getErrorMessage = (error: unknown) =>
  error instanceof Error ? error.message : 'Something went wrong while searching.';

type ExecuteSearchOptions = {
  ignoreDuplicate?: boolean;
  page: number;
  persistRecent?: boolean;
  searchQuery: string;
  tab: SearchTabKey;
};

export const useSearchController = () => {
  const [query, setQuery] = useState('');
  const [activeTab, setActiveTab] = useState<SearchTabKey>('For You');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [paginationError, setPaginationError] = useState<string | null>(null);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [results, setResults] = useState(createEmptySearchResults);
  const [pagination, setPagination] = useState(() =>
    createInitialPagination(SEARCH_PAGE_LIMIT),
  );

  const isMountedRef = useRef(true);
  const requestIdRef = useRef(0);
  const lastRequestSignatureRef = useRef('');
  const recentSearchesRef = useRef<string[]>([]);
  const executeSearchRef = useRef<((options: ExecuteSearchOptions) => Promise<void>) | null>(
    null,
  );

  const deferredQuery = useDeferredValue(query);
  const normalizedQuery = useMemo(() => normalizeSearchQuery(query), [query]);
  const normalizedDeferredQuery = useMemo(
    () => normalizeSearchQuery(deferredQuery),
    [deferredQuery],
  );
  const hasQuery = normalizedQuery.length > 0;
  const trendingSearches = useMemo(() => defaultTrendingSearches.slice(0, 5), []);

  useEffect(() => {
    recentSearchesRef.current = recentSearches;
  }, [recentSearches]);

  useEffect(() => {
    const hydrateRecentSearches = async () => {
      const storedSearches = await loadRecentSearches();

      if (!isMountedRef.current) {
        return;
      }

      setRecentSearches(storedSearches);
    };

    void hydrateRecentSearches();

    return () => {
      isMountedRef.current = false;
      requestIdRef.current += 1;
    };
  }, []);

  const resetSearchState = useCallback(() => {
    setLoading(false);
    setLoadingMore(false);
    setError(null);
    setPaginationError(null);
    setResults(createEmptySearchResults());
    setPagination(createInitialPagination(SEARCH_PAGE_LIMIT));
  }, []);

  const persistRecentSearch = useCallback(async (value: string) => {
    const nextSearches = await saveRecentSearch(value, recentSearchesRef.current);

    recentSearchesRef.current = nextSearches;

    if (!isMountedRef.current) {
      return;
    }

    setRecentSearches(nextSearches);
  }, []);

  const executeSearch = useCallback(
    async ({
      ignoreDuplicate = false,
      page,
      persistRecent = false,
      searchQuery,
      tab,
    }: ExecuteSearchOptions) => {
      const normalizedValue = normalizeSearchQuery(searchQuery);
      if (!normalizedValue) {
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

      if (persistRecent) {
        await persistRecentSearch(normalizedValue);
      }

      if (page === 1) {
        setLoading(true);
        setError(null);
        setPaginationError(null);
        setPagination(createInitialPagination(SEARCH_PAGE_LIMIT));
      } else {
        setLoadingMore(true);
        setPaginationError(null);
      }

      try {
        const response = await searchContent({
          query: normalizedValue,
          type: searchTabApiTypeMap[tab],
          page,
          limit: SEARCH_PAGE_LIMIT,
        });

        if (!isMountedRef.current || requestId !== requestIdRef.current) {
          return;
        }

        setResults(currentResults =>
          page === 1
            ? response.results
            : mergeSearchResults(currentResults, response.results),
        );
        setPagination(response.pagination);
      } catch (searchError) {
        if (!isMountedRef.current || requestId !== requestIdRef.current) {
          return;
        }

        const nextErrorMessage = getErrorMessage(searchError);
        if (page === 1) {
          setResults(createEmptySearchResults());
          setPagination(createInitialPagination(SEARCH_PAGE_LIMIT));
          setError(nextErrorMessage);
        } else {
          setPaginationError(nextErrorMessage);
        }
      } finally {
        if (!isMountedRef.current || requestId !== requestIdRef.current) {
          return;
        }

        setLoading(false);
        setLoadingMore(false);
      }
    },
    [persistRecentSearch, resetSearchState],
  );

  useEffect(() => {
    executeSearchRef.current = executeSearch;
  }, [executeSearch]);

  useEffect(() => {
    if (!hasQuery) {
      resetSearchState();
      lastRequestSignatureRef.current = '';
      return;
    }

    const debounceTimeout = setTimeout(() => {
      void executeSearchRef.current?.({
        page: 1,
        searchQuery: normalizedQuery,
        tab: activeTab,
      });
    }, SEARCH_DEBOUNCE_MS);

    return () => clearTimeout(debounceTimeout);
  }, [activeTab, hasQuery, normalizedQuery, resetSearchState]);

  const runSearchTerm = useCallback(
    (value: string, tab: SearchTabKey = 'For You') => {
      const nextQuery = normalizeSearchQuery(value);
      if (!nextQuery) {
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

    if (!normalizeSearchQuery(value)) {
      setActiveTab('For You');
      lastRequestSignatureRef.current = '';
    }
  }, []);

  const handleSearch = useCallback(() => {
    if (!hasQuery) {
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
  }, [activeTab, executeSearch, hasQuery, normalizedQuery]);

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
    if (!hasQuery || loading || loadingMore || !pagination.hasMore) {
      return;
    }

    void executeSearch({
      page: pagination.page + 1,
      searchQuery: normalizedQuery,
      tab: activeTab,
    });
  }, [
    activeTab,
    executeSearch,
    hasQuery,
    loading,
    loadingMore,
    normalizedQuery,
    pagination.hasMore,
    pagination.page,
  ]);

  const handleRetry = useCallback(() => {
    if (!hasQuery) {
      return;
    }

    void executeSearch({
      ignoreDuplicate: true,
      page: 1,
      searchQuery: normalizedQuery,
      tab: activeTab,
    });
  }, [activeTab, executeSearch, hasQuery, normalizedQuery]);

  const handleRetryLoadMore = useCallback(() => {
    if (!hasQuery) {
      return;
    }

    void executeSearch({
      ignoreDuplicate: true,
      page: pagination.page + 1,
      searchQuery: normalizedQuery,
      tab: activeTab,
    });
  }, [activeTab, executeSearch, hasQuery, normalizedQuery, pagination.page]);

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

  return {
    activeTab,
    error,
    handleClear,
    handleLoadMore,
    handleQueryChange,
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
    results,
    suggestions,
    trendingSearches,
  };
};

