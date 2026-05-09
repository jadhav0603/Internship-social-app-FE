import {API_BASE_URL} from '../config/api';
import {
  AccountResult,
  PlaceResult,
  PostResult,
  SearchApiType,
  SearchPagination,
  SearchResultsByType,
  TagResult,
} from '../screens/search/data';
import {createEmptySearchResults} from '../screens/search/search.utils';

type SearchRequestParams = {
  query: string;
  type: SearchApiType;
  page: number;
  limit: number;
};

export type SearchRequestResult = {
  pagination: SearchPagination;
  results: SearchResultsByType;
};

type NormalizedPayloadResults = {
  isGrouped: boolean;
  results: SearchResultsByType;
};

type SearchApiPayload = {
  data?: unknown;
  hasMore?: unknown;
  message?: string;
  nextPage?: unknown;
  page?: unknown;
  pagination?: unknown;
  results?: unknown;
  success?: boolean;
  total?: unknown;
};

const accountAccents = ['#6FA9FF', '#2DD4FF', '#8FD3A6', '#F6C667', '#F58FB5'];
const postTints = ['#355C7D', '#6C5B7B', '#C06C84', '#F67280', '#4ECDC4', '#FFB347'];

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const getObject = (value: unknown) => (isObject(value) ? value : null);

const getArray = (value: unknown) => (Array.isArray(value) ? value : null);

const getString = (source: Record<string, unknown>, keys: string[]) => {
  for (const key of keys) {
    const value = source[key];

    if (typeof value === 'string' && value.trim()) {
      return value.trim();
    }
  }

  return '';
};

const getOptionalString = (source: Record<string, unknown>, keys: string[]) => {
  const value = getString(source, keys);
  return value || undefined;
};

const getNumber = (source: Record<string, unknown>, keys: string[]) => {
  for (const key of keys) {
    const value = source[key];

    if (typeof value === 'number' && Number.isFinite(value)) {
      return value;
    }

    if (typeof value === 'string') {
      const numericValue = Number(value);
      if (Number.isFinite(numericValue)) {
        return numericValue;
      }
    }
  }

  return null;
};

const getBoolean = (source: Record<string, unknown>, keys: string[]) => {
  for (const key of keys) {
    const value = source[key];

    if (typeof value === 'boolean') {
      return value;
    }
  }

  return null;
};

const formatCompactNumber = (value: number) => {
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(value >= 10_000_000 ? 0 : 1).replace(/\.0$/, '')}M`;
  }

  if (value >= 1_000) {
    return `${(value / 1_000).toFixed(value >= 10_000 ? 0 : 1).replace(/\.0$/, '')}K`;
  }

  return `${value}`;
};

const formatCountLabel = (
  source: Record<string, unknown>,
  stringKeys: string[],
  numberKeys: string[],
  suffix: string,
  fallback: string,
) => {
  const explicitLabel = getString(source, stringKeys);
  if (explicitLabel) {
    return explicitLabel;
  }

  const countValue = getNumber(source, numberKeys);
  if (countValue === null) {
    return fallback;
  }

  return `${formatCompactNumber(countValue)} ${suffix}`;
};

const resolveId = (source: Record<string, unknown>, prefix: string, index: number) =>
  getString(source, ['id', '_id', 'uid', 'slug']) || `${prefix}-${index}`;

const ensureHandle = (value: string, fallback: string) => {
  const nextValue = value || fallback.replace(/\s+/g, '').toLowerCase();
  return nextValue.startsWith('@') ? nextValue : `@${nextValue}`;
};

const ensureTag = (value: string, fallback: string) => {
  const nextValue = value || fallback.replace(/\s+/g, '').toLowerCase();
  return nextValue.startsWith('#') ? nextValue : `#${nextValue}`;
};

const getAccountResult = (item: unknown, index: number): AccountResult | null => {
  const source = getObject(item);
  if (!source) {
    return null;
  }

  const name = getString(source, ['displayName', 'name', 'fullName', 'title']) || 'Unknown account';
  const handleValue = getString(source, ['handle', 'username', 'userName', 'userHandle']);

  return {
    id: resolveId(source, 'account', index),
    name,
    handle: ensureHandle(handleValue, name),
    followers: formatCountLabel(
      source,
      ['followersLabel'],
      ['followersCount', 'followerCount', 'followers'],
      'followers',
      'New creator',
    ),
    posts: formatCountLabel(
      source,
      ['postsLabel'],
      ['postsCount', 'postCount', 'posts'],
      'posts',
      'No posts yet',
    ),
    bio:
      getString(source, ['bio', 'headline', 'subtitle', 'description']) ||
      'No bio available yet.',
    accent:
      getString(source, ['accent', 'accentColor', 'avatarColor', 'color']) ||
      accountAccents[index % accountAccents.length],
    avatarUri: getOptionalString(source, [
      'avatarUri',
      'avatarURL',
      'avatarUrl',
      'avatar',
      'profileImage',
      'photoURL',
      'photoUrl',
      'imageUrl',
      'image',
    ]),
    verified:
      getBoolean(source, ['verified', 'isVerified']) ||
      false,
  };
};

const getPostResult = (item: unknown, index: number): PostResult | null => {
  const source = getObject(item);
  if (!source) {
    return null;
  }

  const title =
    getString(source, ['title', 'caption', 'content', 'text', 'name']) || `Post ${index + 1}`;

  return {
    id: resolveId(source, 'post', index),
    title: title.length > 32 ? `${title.slice(0, 29)}...` : title,
    tint:
      getString(source, ['tint', 'thumbnailColor', 'coverColor', 'color']) ||
      postTints[index % postTints.length],
    imageUri: getOptionalString(source, [
      'imageUri',
      'imageURL',
      'imageUrl',
      'image',
      'photoUrl',
      'thumbnailUrl',
      'coverImage',
      'coverPhoto',
    ]),
    subtitle: getOptionalString(source, ['subtitle', 'description', 'caption']),
  };
};

const getPlaceResult = (item: unknown, index: number): PlaceResult | null => {
  const source = getObject(item);
  if (!source) {
    return null;
  }

  const name = getString(source, ['name', 'title']) || `Place ${index + 1}`;
  const city = getString(source, ['city']);
  const country = getString(source, ['country']);
  const locationParts = [city, country].filter(Boolean);

  return {
    id: resolveId(source, 'place', index),
    name,
    meta:
      getString(source, ['meta', 'address', 'subtitle']) ||
      locationParts.join(', ') ||
      'Location details unavailable',
    vibe:
      getString(source, ['vibe', 'category', 'description', 'summary']) ||
      'Fresh place recommendations',
    thumbnailUri: getOptionalString(source, [
      'thumbnailUri',
      'thumbnailURL',
      'thumbnailUrl',
      'imageUri',
      'imageUrl',
      'photoUrl',
    ]),
  };
};

const getTagResult = (item: unknown, index: number): TagResult | null => {
  const source = getObject(item);
  if (!source) {
    return null;
  }

  const rawTag = getString(source, ['tag', 'name', 'label', 'title']) || `topic${index + 1}`;

  return {
    id: resolveId(source, 'tag', index),
    tag: ensureTag(rawTag, rawTag),
    posts: formatCountLabel(
      source,
      ['postsLabel'],
      ['postsCount', 'postCount', 'posts'],
      'posts',
      'Growing',
    ),
    pulse: getString(source, ['pulse', 'trend', 'trendLabel', 'status']) || 'Trending',
  };
};

const uniqueById = <T extends {id: string}>(items: T[]) => {
  const seen = new Set<string>();

  return items.filter(item => {
    if (seen.has(item.id)) {
      return false;
    }

    seen.add(item.id);
    return true;
  });
};

const classifyFlatResult = (item: unknown): keyof SearchResultsByType | null => {
  const source = getObject(item);
  if (!source) {
    return null;
  }

  const typeValue = getString(source, ['type', 'resultType', 'entityType']).toLowerCase();

  if (typeValue === 'user' || typeValue === 'users' || typeValue === 'account' || typeValue === 'accounts') {
    return 'accounts';
  }

  if (typeValue === 'post' || typeValue === 'posts') {
    return 'posts';
  }

  if (typeValue === 'place' || typeValue === 'places' || typeValue === 'location') {
    return 'places';
  }

  if (typeValue === 'tag' || typeValue === 'tags' || typeValue === 'hashtag') {
    return 'tags';
  }

  if (getString(source, ['handle', 'username', 'userName'])) {
    return 'accounts';
  }

  if (getString(source, ['tag']) || getString(source, ['name']).startsWith('#')) {
    return 'tags';
  }

  if (getString(source, ['address', 'city', 'country', 'location'])) {
    return 'places';
  }

  return 'posts';
};

const appendMappedResult = (
  collection: SearchResultsByType,
  key: keyof SearchResultsByType,
  item: unknown,
  index: number,
) => {
  if (key === 'accounts') {
    const result = getAccountResult(item, index);
    if (result) {
      collection.accounts.push(result);
    }
    return;
  }

  if (key === 'posts') {
    const result = getPostResult(item, index);
    if (result) {
      collection.posts.push(result);
    }
    return;
  }

  if (key === 'places') {
    const result = getPlaceResult(item, index);
    if (result) {
      collection.places.push(result);
    }
    return;
  }

  const result = getTagResult(item, index);
  if (result) {
    collection.tags.push(result);
  }
};

const mapTypedArray = (items: unknown[], key: keyof SearchResultsByType) => {
  const mapped = createEmptySearchResults();

  items.forEach((item, index) => {
    appendMappedResult(mapped, key, item, index);
  });

  return mapped;
};

const mapFlatResults = (items: unknown[]) => {
  const mapped = createEmptySearchResults();

  items.forEach((item, index) => {
    const key = classifyFlatResult(item);
    if (!key) {
      return;
    }

    appendMappedResult(mapped, key, item, index);
  });

  return mapped;
};

const getCollectionsFromObject = (source: Record<string, unknown>) => {
  const users = getArray(source.users) || getArray(source.accounts) || getArray(source.userResults);
  const posts = getArray(source.posts) || getArray(source.postResults);
  const places = getArray(source.places) || getArray(source.placeResults) || getArray(source.locations);
  const tags = getArray(source.tags) || getArray(source.tagResults) || getArray(source.hashtags);

  if (!users && !posts && !places && !tags) {
    return null;
  }

  return {
    accounts: users ? mapTypedArray(users, 'accounts').accounts : [],
    posts: posts ? mapTypedArray(posts, 'posts').posts : [],
    places: places ? mapTypedArray(places, 'places').places : [],
    tags: tags ? mapTypedArray(tags, 'tags').tags : [],
  };
};

const getResultsFromPayload = (
  payload: SearchApiPayload,
  type: SearchApiType,
): NormalizedPayloadResults => {
  const payloadData = getObject(payload.data) ?? payload;
  const nestedResults = getObject(payloadData.results);
  const nestedResultsArray = getArray(payloadData.results);

  const directCollections = getCollectionsFromObject(payloadData);
  if (directCollections) {
    return {
      isGrouped: true,
      results: directCollections,
    };
  }

  if (nestedResults) {
    const nestedCollections = getCollectionsFromObject(nestedResults);
    if (nestedCollections) {
      return {
        isGrouped: true,
        results: nestedCollections,
      };
    }
  }

  const directArray =
    getArray(payload.data) || getArray(payload.results) || nestedResultsArray;
  if (!directArray) {
    return {
      isGrouped: false,
      results: createEmptySearchResults(),
    };
  }

  if (type === 'users') {
    return {
      isGrouped: false,
      results: mapTypedArray(directArray, 'accounts'),
    };
  }

  if (type === 'posts') {
    return {
      isGrouped: false,
      results: mapTypedArray(directArray, 'posts'),
    };
  }

  if (type === 'places') {
    return {
      isGrouped: false,
      results: mapTypedArray(directArray, 'places'),
    };
  }

  if (type === 'tags') {
    return {
      isGrouped: false,
      results: mapTypedArray(directArray, 'tags'),
    };
  }

  return {
    isGrouped: false,
    results: mapFlatResults(directArray),
  };
};

const getPaginationFromPayload = (
  payload: SearchApiPayload,
  isGrouped: boolean,
  resultCounts: number,
  page: number,
  limit: number,
  type: SearchApiType,
): SearchPagination => {
  const payloadData = getObject(payload.data) ?? payload;
  const paginationSource =
    getObject(payloadData.pagination) ||
    getObject(payload.pagination) ||
    getObject(payloadData.results) ||
    payloadData;

  const resolvedPage = getNumber(paginationSource, ['page']) ?? getNumber(payloadData, ['page']) ?? page;
  const resolvedLimit =
    getNumber(paginationSource, ['limit']) ?? getNumber(payloadData, ['limit']) ?? limit;
  const total =
    getNumber(paginationSource, ['total', 'count']) ?? getNumber(payloadData, ['total', 'count']);
  const nextPage = getNumber(paginationSource, ['nextPage']) ?? getNumber(payloadData, ['nextPage']);
  const hasMoreFlag =
    getBoolean(paginationSource, ['hasMore']) ?? getBoolean(payloadData, ['hasMore']);

  return {
    page: resolvedPage,
    limit: resolvedLimit,
    total,
    hasMore:
      hasMoreFlag ??
      (nextPage !== null
        ? nextPage > resolvedPage
        : total !== null
          ? resolvedPage * resolvedLimit < total
          : isGrouped && type === ''
            ? false
            : resultCounts >= resolvedLimit),
  };
};

export const searchContent = async ({
  limit,
  page,
  query,
  type,
}: SearchRequestParams): Promise<SearchRequestResult> => {
  const searchParams = [
    `q=${encodeURIComponent(query)}`,
    `type=${encodeURIComponent(type)}`,
    `page=${encodeURIComponent(`${page}`)}`,
    `limit=${encodeURIComponent(`${limit}`)}`,
  ].join('&');

  const response = await fetch(`${API_BASE_URL}/search?${searchParams}`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  const responseText = await response.text();
  let payload: SearchApiPayload = {};

  if (responseText) {
    try {
      payload = JSON.parse(responseText) as SearchApiPayload;
    } catch {
      payload = {};
    }
  }

  if (!response.ok || payload.success === false) {
    throw new Error(payload.message || 'Unable to load search results right now.');
  }

  const normalizedPayload = getResultsFromPayload(payload, type);
  const results = normalizedPayload.results;
  const resultCounts =
    results.accounts.length +
    results.posts.length +
    results.places.length +
    results.tags.length;

  return {
    results: {
      accounts: uniqueById(results.accounts),
      posts: uniqueById(results.posts),
      places: uniqueById(results.places),
      tags: uniqueById(results.tags),
    },
    pagination: getPaginationFromPayload(
      payload,
      normalizedPayload.isGrouped,
      resultCounts,
      page,
      limit,
      type,
    ),
  };
};
