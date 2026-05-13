import React, { memo } from 'react';
import { Pressable, Text, View } from 'react-native';
import { DotLottie } from '@lottiefiles/dotlottie-react-native';

import { SearchResultsByType, SearchSuggestion, SearchTabKey } from '../data';
import {
  RecentSearchItem,
  TrendingSearchItem,
} from '../../../services/searchService';
import { getResultCountForTab } from '../search.utils';
import { HighlightedText } from './HighlightedText';
import { RecentSearchList } from './RecentSearchList';
import { SearchFadeImage } from './SearchFadeImage';
import styles from './searchSections.styles';

const noResultsAnimation = require('../../../assets/animations/cat ye purple.json');

const SectionTitle = memo(({ title }: { title: string }) => (
  <Text style={styles.sectionTitle}>{title}</Text>
));

const SuggestionSourcePill = memo(
  ({ source }: { source: SearchSuggestion['source'] }) => (
    <View style={styles.suggestionPill}>
      <Text style={styles.suggestionPillText}>{source}</Text>
    </View>
  ),
);

const AvatarBadge = memo(
  ({
    avatarUri,
    label,
    tint,
  }: {
    avatarUri?: string;
    label: string;
    tint: string;
  }) => (
    <View style={[styles.avatar, { backgroundColor: `${tint}22` }]}>
      {avatarUri ? (
        <SearchFadeImage
          style={styles.avatarImageShell}
          tintColor={`${tint}22`}
          uri={avatarUri}
        />
      ) : (
        <Text style={[styles.avatarText, { color: tint }]}>
          {label.slice(0, 1).toUpperCase()}
        </Text>
      )}
    </View>
  ),
);

const AccountCard = memo(
  ({
    accountId,
    bio,
    followers,
    handle,
    highlightQuery,
    name,
    onPress,
    posts,
    tint,
    avatarUri,
    verified,
  }: {
    accountId: string;
    avatarUri?: string;
    bio: string;
    followers: string;
    handle?: string;
    highlightQuery: string;
    name: string;
    onPress?: (accountId: string) => void;
    posts: string;
    tint: string;
    verified?: boolean;
  }) => (
    <Pressable
      style={styles.accountCard}
      onPress={onPress ? () => onPress(accountId) : undefined}
    >
      <AvatarBadge avatarUri={avatarUri} label={name} tint={tint} />
      <View style={styles.accountBody}>
        <View style={styles.accountHeader}>
          <View style={styles.accountIdentity}>
            <View style={styles.accountNameRow}>
              <HighlightedText
                highlightStyle={styles.highlightText}
                query={highlightQuery}
                style={styles.accountName}
                text={name}
              />
              {verified ? <View style={styles.verifiedDot} /> : null}
            </View>
            {handle ? (
              <HighlightedText
                highlightStyle={styles.highlightText}
                query={highlightQuery}
                style={styles.accountHandle}
                text={handle}
              />
            ) : null}
            <HighlightedText
              highlightStyle={styles.highlightText}
              numberOfLines={2}
              query={highlightQuery}
              style={styles.accountBio}
              text={bio}
            />
          </View>
          <View style={styles.accountMetaPill}>
            <Text style={styles.accountMeta}>{followers}</Text>
            <Text style={styles.accountMeta}>{posts}</Text>
          </View>
        </View>
      </View>
    </Pressable>
  ),
);

const PostsGrid = memo(
  ({
    compact,
    highlightQuery,
    onPressPost,
    posts,
  }: {
    compact?: boolean;
    highlightQuery: string;
    onPressPost?: (postId: string) => void;
    posts: SearchResultsByType['posts'];
  }) => (
    <View style={styles.grid}>
      {posts.map(post => (
        <Pressable
          key={post.id}
          style={[
            styles.postTile,
            compact ? styles.postTileCompact : null,
            { backgroundColor: post.tint },
          ]}
          onPress={onPressPost ? () => onPressPost(post.id) : undefined}
        >
          {post.imageUri ? (
            <SearchFadeImage
              style={styles.postImage}
              tintColor={post.tint}
              uri={post.imageUri}
            />
          ) : null}
          <View style={styles.postScrim} />
          <HighlightedText
            highlightStyle={styles.highlightText}
            numberOfLines={2}
            query={highlightQuery}
            style={styles.postLabel}
            text={post.title}
          />
        </Pressable>
      ))}
    </View>
  ),
);

const EmptyStateCard = memo(
  ({ description, title }: { description: string; title: string }) => (
    <View style={[styles.card, styles.stateCard]}>
      <View style={styles.emptyStateOrb}>
        <View style={styles.emptyStateOrbCore} />
      </View>
      <Text style={styles.stateTitle}>{title}</Text>
      <Text style={styles.stateText}>{description}</Text>
    </View>
  ),
);

const NoResultsStateCard = memo(
  ({
    description,
    query,
    title,
  }: {
    description: string;
    query?: string;
    title: string;
  }) => (
    <View style={[styles.card, styles.noResultsCard]}>
      <View style={styles.noResultsBackdrop} />
      <View style={styles.noResultsHeader}>
        <View style={styles.noResultsEyebrow}>
          <View style={styles.noResultsEyebrowDot} />
          <Text style={styles.noResultsEyebrowText}>Search</Text>
        </View>
      </View>

      <View style={styles.noResultsAnimationShell}>
        <DotLottie
          autoplay
          loop
          source={noResultsAnimation}
          style={styles.noResultsAnimation}
        />
      </View>

      <View style={styles.noResultsContent}>
        <Text style={styles.noResultsTitle}>{title}</Text>
        <Text style={styles.noResultsText}>{description}</Text>

        {query ? (
          <View style={styles.noResultsQueryPill}>
            <Text numberOfLines={1} style={styles.noResultsQueryText}>
              {`"${query}"`}
            </Text>
          </View>
        ) : null}
      </View>
    </View>
  ),
);

const ErrorStateCard = memo(
  ({ onRetry, query }: { onRetry: () => void; query: string }) => (
    <View style={[styles.card, styles.stateCard]}>
      <Text style={styles.stateTitle}>Search unavailable</Text>
      <Text
        style={styles.stateText}
      >{`We couldn't load results for "${query}" right now.`}</Text>
      <Pressable onPress={onRetry} style={styles.stateButton}>
        <Text style={styles.stateButtonText}>Try Again</Text>
      </Pressable>
    </View>
  ),
);

const DefaultSearchContentComponent = ({
  onOpenRecentSearches,
  onRemoveRecentSearch,
  onSelectRecentSearch,
  onSelectTrendingSearch,
  recentSearches,
  trendingSearches,
}: {
  onOpenRecentSearches: () => void;
  onRemoveRecentSearch: (value: string) => void;
  onSelectRecentSearch: (value: string) => void;
  onSelectTrendingSearch: (value: string) => void;
  recentSearches: RecentSearchItem[];
  trendingSearches: TrendingSearchItem[];
}) => {
  const previewRecentSearches = recentSearches.slice(0, 5);

  return (
    <View style={styles.container}>
      <View style={styles.recentSection}>
        <View style={styles.sectionHeaderRow}>
          <SectionTitle title="Recent" />
          <Pressable onPress={onOpenRecentSearches} style={styles.seeAllButton}>
            <Text style={styles.seeAllText}>See all</Text>
          </Pressable>
        </View>
        <RecentSearchList
          items={previewRecentSearches}
          onRemoveItem={onRemoveRecentSearch}
          onSelectItem={onSelectRecentSearch}
        />
      </View>

      <View style={styles.card}>
        <SectionTitle title="Trending Searches" />
        <View style={styles.trendingWrap}>
          {trendingSearches.map(item => (
            <Pressable
              key={item.keyword}
              onPress={() => onSelectTrendingSearch(item.keyword)}
              style={styles.trendingPill}
            >
              <Text style={styles.trendingPillText}>{item.keyword}</Text>
            </Pressable>
          ))}
        </View>
      </View>
    </View>
  );
};

export const DefaultSearchContent = memo(DefaultSearchContentComponent);

const SearchSuggestionsContentComponent = ({
  onSelectSuggestion,
  query,
  suggestions,
}: {
  onSelectSuggestion: (value: string) => void;
  query: string;
  suggestions: SearchSuggestion[];
}) => (
  <View style={styles.container}>
    <View style={styles.card}>
      <View style={styles.suggestionHeader}>
        <SectionTitle title="Suggestions" />
        <Text style={styles.suggestionHint}>Auto-complete</Text>
      </View>
      {suggestions.map(suggestion => (
        <Pressable
          key={suggestion.id}
          onPress={() => onSelectSuggestion(suggestion.label)}
          style={styles.suggestionRow}
        >
          <View style={styles.suggestionTextBlock}>
            <HighlightedText
              highlightStyle={styles.highlightText}
              query={query}
              style={styles.suggestionText}
              text={suggestion.label}
            />
            {suggestion.subtitle ? (
              <Text style={styles.suggestionSubtitle}>
                {suggestion.subtitle}
              </Text>
            ) : null}
          </View>
          <SuggestionSourcePill source={suggestion.source} />
        </Pressable>
      ))}
    </View>
  </View>
);

export const SearchSuggestionsContent = memo(SearchSuggestionsContentComponent);

const ForYouResults = memo(
  ({
    highlightQuery,
    onPressAccount,
    onPressPlace,
    onPressPost,
    onPressTag,
    results,
  }: {
    highlightQuery: string;
    onPressAccount: (accountId: string) => void;
    onPressPlace: (placeId: string) => void;
    onPressPost: (postId: string) => void;
    onPressTag: (tagId: string) => void;
    results: SearchResultsByType;
  }) => {
    const hasAnyResult =
      results.accounts.length > 0 ||
      results.posts.length > 0 ||
      results.tags.length > 0 ||
      results.places.length > 0;

    if (!hasAnyResult) {
      return (
        <View style={styles.container}>
          <NoResultsStateCard
            title="No results found"
            description="Try another keyword, handle, tag, or place."
            query={highlightQuery}
          />
        </View>
      );
    }

    return (
      <View style={styles.container}>
        {results.accounts.length > 0 ? (
          <View style={styles.card}>
            <SectionTitle title="#Accounts" />
            {results.accounts.map(account => (
              <AccountCard
                accountId={account.id}
                key={account.id}
                avatarUri={account.avatarUri}
                bio={account.bio}
                followers={account.followers}
                handle={account.handle}
                highlightQuery={highlightQuery}
                name={account.name}
                onPress={onPressAccount}
                posts={account.posts}
                tint={account.accent}
                verified={account.verified}
              />
            ))}
          </View>
        ) : null}

        {results.posts.length > 0 ? (
          <View style={styles.card}>
            <SectionTitle title="#Posts" />
            <PostsGrid
              compact
              highlightQuery={highlightQuery}
              onPressPost={onPressPost}
              posts={results.posts}
            />
          </View>
        ) : null}

        {results.tags.length > 0 ? (
          <View style={styles.card}>
            <SectionTitle title="#Tags" />
            <View style={styles.tagWrap}>
              {results.tags.map(tag => (
                <Pressable
                  key={tag.id}
                  style={styles.tagPill}
                  onPress={() => onPressTag(tag.id)}
                >
                  <HighlightedText
                    highlightStyle={styles.highlightText}
                    query={highlightQuery}
                    style={styles.tagName}
                    text={tag.tag}
                  />
                  <Text style={styles.tagMeta}>{tag.posts}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}

        {results.places.length > 0 ? (
          <View style={styles.card}>
            <SectionTitle title="#Places" />
            {results.places.map(place => (
              <Pressable
                key={place.id}
                style={styles.placeRow}
                onPress={() => onPressPlace(place.id)}
              >
                <View style={styles.placeThumbWrap}>
                  {place.thumbnailUri ? (
                    <SearchFadeImage
                      style={styles.placeThumb}
                      tintColor="rgba(45, 212, 255, 0.22)"
                      uri={place.thumbnailUri}
                    />
                  ) : (
                    <View style={styles.placeDot} />
                  )}
                </View>
                <View style={styles.placeBody}>
                  <HighlightedText
                    highlightStyle={styles.highlightText}
                    query={highlightQuery}
                    style={styles.placeName}
                    text={place.name}
                  />
                  <HighlightedText
                    highlightStyle={styles.highlightText}
                    query={highlightQuery}
                    style={styles.placeMeta}
                    text={place.meta}
                  />
                  <HighlightedText
                    highlightStyle={styles.highlightText}
                    numberOfLines={2}
                    query={highlightQuery}
                    style={styles.placeVibe}
                    text={place.vibe}
                  />
                </View>
              </Pressable>
            ))}
          </View>
        ) : null}
      </View>
    );
  },
);

const AccountsResults = memo(
  ({
    highlightQuery,
    onPressAccount,
    results,
  }: {
    highlightQuery: string;
    onPressAccount: (accountId: string) => void;
    results: SearchResultsByType;
  }) => {
    return (
      <View style={styles.container}>
        {results.accounts.length > 0 ? (
          <View style={styles.card}>
            <SectionTitle title="Accounts" />
            {results.accounts.map(account => (
              <AccountCard
                accountId={account.id}
                key={account.id}
                avatarUri={account.avatarUri}
                bio={account.bio}
                followers={account.followers}
                handle={account.handle}
                highlightQuery={highlightQuery}
                name={account.name}
                onPress={onPressAccount}
                posts={account.posts}
                tint={account.accent}
                verified={account.verified}
              />
            ))}
          </View>
        ) : (
          <NoResultsStateCard
            title="No accounts found"
            description="Try searching with a full handle or creator name."
            query={highlightQuery}
          />
        )}
      </View>
    );
  },
);

const PostsResults = memo(
  ({
    highlightQuery,
    onPressPost,
    results,
  }: {
    highlightQuery: string;
    onPressPost: (postId: string) => void;
    results: SearchResultsByType;
  }) => {
    return (
      <View style={styles.container}>
        {results.posts.length > 0 ? (
          <View style={styles.card}>
            <SectionTitle title="Posts" />
            <PostsGrid
              highlightQuery={highlightQuery}
              onPressPost={onPressPost}
              posts={results.posts}
            />
          </View>
        ) : (
          <NoResultsStateCard
            title="No posts found"
            description="Try broader keywords or switch back to For You."
            query={highlightQuery}
          />
        )}
      </View>
    );
  },
);

const PlacesResults = memo(
  ({
    highlightQuery,
    onPressPlace,
    results,
  }: {
    highlightQuery: string;
    onPressPlace: (placeId: string) => void;
    results: SearchResultsByType;
  }) => {
    return (
      <View style={styles.container}>
        {results.places.length > 0 ? (
          <View style={styles.card}>
            <SectionTitle title="Places" />
            {results.places.map(place => (
              <Pressable
                key={place.id}
                style={styles.placeRow}
                onPress={() => onPressPlace(place.id)}
              >
                <View style={styles.placeThumbWrap}>
                  {place.thumbnailUri ? (
                    <SearchFadeImage
                      style={styles.placeThumb}
                      tintColor="rgba(45, 212, 255, 0.22)"
                      uri={place.thumbnailUri}
                    />
                  ) : (
                    <View style={styles.placeDot} />
                  )}
                </View>
                <View style={styles.placeBody}>
                  <HighlightedText
                    highlightStyle={styles.highlightText}
                    query={highlightQuery}
                    style={styles.placeName}
                    text={place.name}
                  />
                  <HighlightedText
                    highlightStyle={styles.highlightText}
                    query={highlightQuery}
                    style={styles.placeMeta}
                    text={place.meta}
                  />
                  <HighlightedText
                    highlightStyle={styles.highlightText}
                    numberOfLines={2}
                    query={highlightQuery}
                    style={styles.placeVibe}
                    text={place.vibe}
                  />
                </View>
              </Pressable>
            ))}
          </View>
        ) : (
          <NoResultsStateCard
            title="No places found"
            description="Try a city, neighborhood, landmark, or venue name."
            query={highlightQuery}
          />
        )}
      </View>
    );
  },
);

const TagsResults = memo(
  ({
    highlightQuery,
    onPressTag,
    results,
  }: {
    highlightQuery: string;
    onPressTag: (tagId: string) => void;
    results: SearchResultsByType;
  }) => {
    return (
      <View style={styles.container}>
        {results.tags.length > 0 ? (
          <View style={styles.card}>
            <SectionTitle title="Tags" />
            {results.tags.map(tag => (
              <Pressable
                key={tag.id}
                style={styles.tagCard}
                onPress={() => onPressTag(tag.id)}
              >
                <View>
                  <HighlightedText
                    highlightStyle={styles.highlightText}
                    query={highlightQuery}
                    style={styles.tagName}
                    text={tag.tag}
                  />
                  <Text style={styles.tagMeta}>{tag.posts}</Text>
                </View>
                <Text style={styles.tagPulse}>{tag.pulse}</Text>
              </Pressable>
            ))}
          </View>
        ) : (
          <NoResultsStateCard
            title="No tags found"
            description="Try a topic, hashtag, or trending phrase."
            query={highlightQuery}
          />
        )}
      </View>
    );
  },
);

const SearchResultsContentComponent = ({
  activeTab,
  canSearch,
  error,
  onPressAccount,
  onPressPlace,
  onPressPost,
  onPressTag,
  onRetry,
  query,
  results,
}: {
  activeTab: SearchTabKey;
  canSearch: boolean;
  error: string | null;
  onPressAccount: (account: SearchResultsByType['accounts'][number]) => void;
  onPressPlace: (place: SearchResultsByType['places'][number]) => void;
  onPressPost: (post: SearchResultsByType['posts'][number]) => void;
  onPressTag: (tag: SearchResultsByType['tags'][number]) => void;
  onRetry: () => void;
  query: string;
  results: SearchResultsByType;
}) => {
  if (!canSearch) {
    return (
      <View style={styles.container}>
        <EmptyStateCard
          title="Keep typing"
          description="Type at least 2 characters to search users, posts, and places."
        />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.container}>
        <ErrorStateCard onRetry={onRetry} query={query} />
      </View>
    );
  }

  const handlePressAccount = (accountId: string) => {
    const account = results.accounts.find(item => item.id === accountId);

    if (account) {
      onPressAccount(account);
    }
  };

  const handlePressPost = (postId: string) => {
    const post = results.posts.find(item => item.id === postId);

    if (post) {
      onPressPost(post);
    }
  };

  const handlePressPlace = (placeId: string) => {
    const place = results.places.find(item => item.id === placeId);

    if (place) {
      onPressPlace(place);
    }
  };

  const handlePressTag = (tagId: string) => {
    const tag = results.tags.find(item => item.id === tagId);

    if (tag) {
      onPressTag(tag);
    }
  };

  if (activeTab === 'Accounts') {
    return (
      <AccountsResults
        highlightQuery={query}
        onPressAccount={handlePressAccount}
        results={results}
      />
    );
  }

  if (activeTab === 'Posts') {
    return (
      <PostsResults
        highlightQuery={query}
        onPressPost={handlePressPost}
        results={results}
      />
    );
  }

  if (activeTab === 'Places') {
    return (
      <PlacesResults
        highlightQuery={query}
        onPressPlace={handlePressPlace}
        results={results}
      />
    );
  }

  if (activeTab === 'Tags') {
    return (
      <TagsResults
        highlightQuery={query}
        onPressTag={handlePressTag}
        results={results}
      />
    );
  }

  if (getResultCountForTab(results, activeTab) === 0) {
    return (
      <View style={styles.container}>
        <NoResultsStateCard
          title="No results found"
          description={`No results found for "${query}".`}
          query={query}
        />
      </View>
    );
  }

  return (
    <ForYouResults
      highlightQuery={query}
      onPressAccount={handlePressAccount}
      onPressPlace={handlePressPlace}
      onPressPost={handlePressPost}
      onPressTag={handlePressTag}
      results={results}
    />
  );
};

export const SearchResultsContent = memo(SearchResultsContentComponent);
