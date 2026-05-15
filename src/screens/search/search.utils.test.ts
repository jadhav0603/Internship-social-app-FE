import {buildSearchSuggestions, createEmptySearchResults} from './search.utils';

describe('buildSearchSuggestions', () => {
  it('prioritizes exact and prefix matches before looser substring suggestions', () => {
    const results = createEmptySearchResults();

    results.accounts = [
      {
        id: '1',
        name: 'Vijay',
        handle: '@vijay',
        followers: 'Creator',
        posts: '12 posts',
        bio: 'Creator account',
        accent: '#6FA9FF',
      },
      {
        id: '2',
        name: 'The Vijay Show',
        handle: '@show',
        followers: 'Creator',
        posts: '5 posts',
        bio: 'Show account',
        accent: '#2DD4FF',
      },
      {
        id: '3',
        name: 'Travel with Vijay',
        handle: '@travel',
        followers: 'Creator',
        posts: '20 posts',
        bio: 'Travel creator',
        accent: '#8FD3A6',
      },
    ];

    const suggestions = buildSearchSuggestions({
      query: 'vij',
      recentSearches: [{keyword: 'old vij result', searchedAt: new Date().toISOString()}],
      results,
      trendingSearches: [{keyword: 'vijay trending', count: 10}],
    });

    expect(suggestions.map(item => item.label)).toEqual([
      'Vijay',
      'vijay trending',
      'The Vijay Show',
      'Travel with Vijay',
      'old vij result',
    ]);
  });
});
