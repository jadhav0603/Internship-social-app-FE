import {
  AccountResult,
  PlaceResult,
  PostResult,
  SearchPagination,
  SearchResultsByType,
  SearchSuggestion,
  SearchTabKey,
  TagResult,
} from './data';
import {
  PlaceSearchItem,
  PostSearchItem,
  RecentSearchItem,
  SearchResponse,
  SearchTagItem,
  TrendingSearchItem,
  UserSearchItem,
} from '../../services/searchService';

export const normalizeSearchQuery = (value: string) => value.replace(/\s+/g, ' ').trim();

export const normalizeSearchKey = (value: string) => normalizeSearchQuery(value).toLowerCase();

export const escapeSearchPattern = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const createEmptySearchResults = (): SearchResultsByType => ({
  accounts: [],
  posts: [],
  places: [],
  tags: [],
});

export const createInitialPagination = (limit: number): SearchPagination => ({
  page: 0,
  limit,
  hasMore: false,
  total: null,
});

const accountAccents = ['#6FA9FF', '#2DD4FF', '#8FD3A6', '#F6C667', '#F58FB5'];
const postTints = ['#355C7D', '#6C5B7B', '#C06C84', '#F67280', '#4ECDC4', '#FFB347'];

const formatCompactNumber = (value: number) => {
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(value >= 10_000_000 ? 0 : 1).replace(/\.0$/, '')}M`;
  }

  if (value >= 1_000) {
    return `${(value / 1_000).toFixed(value >= 10_000 ? 0 : 1).replace(/\.0$/, '')}K`;
  }

  return `${value}`;
};

const ensureEntityId = (value: string | undefined, fallback: string) => {
  const normalizedValue = normalizeSearchQuery(value || '');
  return normalizedValue || fallback;
};

const ensureHandle = (displayName: string) => {
  const normalizedValue =
    normalizeSearchQuery(displayName).replace(/\s+/g, '').toLowerCase() || 'user';

  return `@${normalizedValue}`;
};

const getPostTitle = (post: PostSearchItem, index: number) => {
  const caption = normalizeSearchQuery(post.caption);

  if (caption) {
    return caption.length > 32 ? `${caption.slice(0, 29)}...` : caption;
  }

  const location = normalizeSearchQuery(post.location);
  if (location) {
    return location;
  }

  return `Post ${index + 1}`;
};

const extractHashtagsFromText = (value: string) =>
  Array.from(new Set((normalizeSearchQuery(value).match(/#[a-z0-9_]+/gi) || []).map(item => item.toLowerCase())));

const mapUserToAccountResult = (user: UserSearchItem, index: number): AccountResult => ({
  id: ensureEntityId(user._id, `account-${index}`),
  name: normalizeSearchQuery(user.displayName) || 'Unknown account',
  handle: ensureHandle(user.displayName),
  followers: 'Creator',
  posts: 'Active profile',
  bio: normalizeSearchQuery(user.bio) || 'No bio available yet.',
  accent: accountAccents[index % accountAccents.length],
  avatarUri: user.photoURL || undefined,
  verified: false,
});

const mapPostToPostResult = (post: PostSearchItem, index: number): PostResult => ({
  id: ensureEntityId(post._id, `post-${index}`),
  title: getPostTitle(post, index),
  tint: postTints[index % postTints.length],
  imageUri: post.mediaType === 'image' && post.mediaUrl ? post.mediaUrl : undefined,
  mediaType: post.mediaType,
  mediaUrl: post.mediaUrl || undefined,
  location: normalizeSearchQuery(post.location) || undefined,
  createdAt: post.createdAt,
  likesCount: post.likesCount,
  commentsCount: post.commentsCount,
  subtitle:
    normalizeSearchQuery(post.location) ||
    `${formatCompactNumber(post.likesCount)} likes`,
});

const mapSearchTagToTagResult = (tag: SearchTagItem): TagResult => ({
  id: ensureEntityId(tag._id, `tag-${normalizeSearchKey(tag.tag) || 'unknown'}`),
  tag: tag.tag.startsWith('#') ? tag.tag : `#${tag.tag}`,
  posts: `${formatCompactNumber(tag.postsCount)} posts`,
  pulse: 'Trending',
});

const mapPlaceToPlaceResult = (place: PlaceSearchItem, index: number): PlaceResult => ({
  id: ensureEntityId(place._id, `place-${index}`),
  name: normalizeSearchQuery(place.name) || `Place ${index + 1}`,
  meta: normalizeSearchQuery(place.meta) || 'Location details unavailable',
  vibe: normalizeSearchQuery(place.vibe) || 'Shared from this place',
  thumbnailUri: place.thumbnailUrl || undefined,
});

export const derivePlacesFromPosts = (posts: PostResult[]): PlaceResult[] => {
  const placesMap = new Map<
    string,
    {
      item: PlaceResult;
      postCount: number;
    }
  >();

  posts.forEach(post => {
    const placeName = normalizeSearchQuery(post.location || '');

    if (!placeName) {
      return;
    }

    const placeKey = normalizeSearchKey(placeName);
    const existingPlace = placesMap.get(placeKey);

    if (existingPlace) {
      existingPlace.postCount += 1;
      existingPlace.item.meta = `${existingPlace.postCount} posts`;

      if (!existingPlace.item.thumbnailUri && post.imageUri) {
        existingPlace.item.thumbnailUri = post.imageUri;
      }

      if (
        post.subtitle &&
        (!existingPlace.item.vibe || existingPlace.item.vibe === 'Shared from this place')
      ) {
        existingPlace.item.vibe = post.subtitle;
      }

      return;
    }

    placesMap.set(placeKey, {
      postCount: 1,
      item: {
        id: `place-${placeKey}`,
        name: placeName,
        meta: '1 post',
        vibe: post.subtitle || 'Shared from this place',
        thumbnailUri: post.imageUri,
      },
    });
  });

  return Array.from(placesMap.values()).map(entry => entry.item);
};

export const deriveTagsFromPosts = (posts: PostSearchItem[]): TagResult[] => {
  const tagsMap = new Map<string, number>();

  posts.forEach(post => {
    const hashtags = Array.isArray(post.hashtags) && post.hashtags.length
      ? post.hashtags
      : extractHashtagsFromText(post.caption);

    hashtags.forEach(hashtag => {
      const normalizedHashtag = hashtag.startsWith('#') ? hashtag.toLowerCase() : `#${hashtag.toLowerCase()}`;
      tagsMap.set(normalizedHashtag, (tagsMap.get(normalizedHashtag) || 0) + 1);
    });
  });

  return Array.from(tagsMap.entries())
    .sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0]))
    .slice(0, 10)
    .map(([tag, count]) => ({
      id: `tag-${tag}`,
      tag,
      posts: `${formatCompactNumber(count)} posts`,
      pulse: 'Trending',
    }));
};

export const mapSearchResponseToResults = (
  payload: SearchResponse,
): SearchResultsByType => {
  const accounts = payload.data.users.map(mapUserToAccountResult);
  const posts = payload.data.posts.map(mapPostToPostResult);
  const places = payload.data.places.length
    ? payload.data.places.map(mapPlaceToPlaceResult)
    : derivePlacesFromPosts(posts);
  const tags = payload.data.hashtags.length
    ? payload.data.hashtags.map(mapSearchTagToTagResult)
    : deriveTagsFromPosts(payload.data.posts);

  console.log('[search][frontend] Mapping search payload for UI.', {
    query: payload.query,
    payload,
    usersCount: accounts.length,
    postsCount: posts.length,
    placesCount: places.length,
    tagsCount: tags.length,
    accounts,
    posts,
    places,
    tags,
  });

  return {
    accounts,
    posts,
    places,
    tags,
  };
};

const mergeById = <T extends {id: string}>(current: T[], incoming: T[]) => {
  const seen = new Set<string>();

  return [...current, ...incoming].filter(item => {
    if (seen.has(item.id)) {
      return false;
    }

    seen.add(item.id);
    return true;
  });
};

export const mergeSearchResults = (
  current: SearchResultsByType,
  incoming: SearchResultsByType,
): SearchResultsByType => {
  const mergedPosts = mergeById(current.posts, incoming.posts);

  return {
    accounts: mergeById(current.accounts, incoming.accounts),
    posts: mergedPosts,
    places: derivePlacesFromPosts(mergedPosts),
    tags: mergeById(current.tags, incoming.tags),
  };
};

export const hasSearchResults = (results: SearchResultsByType) =>
  results.accounts.length > 0 ||
  results.posts.length > 0 ||
  results.places.length > 0 ||
  results.tags.length > 0;

export const getResultCountForTab = (
  results: SearchResultsByType,
  activeTab: SearchTabKey,
) => {
  if (activeTab === 'Accounts') {
    return results.accounts.length;
  }

  if (activeTab === 'Posts') {
    return results.posts.length;
  }

  if (activeTab === 'Places') {
    return results.places.length;
  }

  if (activeTab === 'Tags') {
    return results.tags.length;
  }

  return (
    results.accounts.length +
    results.posts.length +
    results.places.length +
    results.tags.length
  );
};

const createSuggestion = (
  label: string,
  source: SearchSuggestion['source'],
  subtitle?: string,
): SearchSuggestion | null => {
  const normalizedLabel = normalizeSearchQuery(label);

  if (!normalizedLabel) {
    return null;
  }

  return {
    id: `${source}-${normalizeSearchKey(normalizedLabel)}`,
    label: normalizedLabel,
    source,
    subtitle,
  };
};

export const buildSearchSuggestions = ({
  query,
  recentSearches,
  results,
  trendingSearches,
}: {
  query: string;
  recentSearches: RecentSearchItem[];
  results: SearchResultsByType;
  trendingSearches: TrendingSearchItem[];
}) => {
  const normalizedQuery = normalizeSearchKey(query);

  if (!normalizedQuery) {
    return [];
  }

  const pool: Array<SearchSuggestion | null> = [
    ...recentSearches.map(item =>
      createSuggestion(item.keyword, 'recent', 'Recent search'),
    ),
    ...trendingSearches.map(item =>
      createSuggestion(item.keyword, 'trending', `${formatCompactNumber(item.count)} searches`),
    ),
    ...results.accounts.map(account =>
      createSuggestion(account.handle || account.name, 'account', account.name),
    ),
    ...results.posts.map(post =>
      createSuggestion(post.title, 'post', post.subtitle || 'Post result'),
    ),
    ...results.places.map(place =>
      createSuggestion(place.name, 'place', place.meta),
    ),
    ...results.tags.map(tag =>
      createSuggestion(tag.tag, 'tag', tag.posts),
    ),
  ];

  const seen = new Set<string>();

  return pool
    .filter((suggestion): suggestion is SearchSuggestion => Boolean(suggestion))
    .filter(suggestion => normalizeSearchKey(suggestion.label).includes(normalizedQuery))
    .filter(suggestion => {
      const key = normalizeSearchKey(suggestion.label);

      if (seen.has(key)) {
        return false;
      }

      seen.add(key);
      return true;
    })
    .slice(0, 6);
};
