export type SearchTabKey = 'For You' | 'Accounts' | 'Posts' | 'Places' | 'Tags';
export type SearchApiType = '' | 'users' | 'posts' | 'places' | 'tags';

export type AccountResult = {
  id: string;
  firebaseUid?: string;
  name: string;
  handle?: string;
  followers: string;
  posts: string;
  bio: string;
  accent: string;
  avatarUri?: string;
  verified?: boolean;
};

export type PlaceResult = {
  id: string;
  name: string;
  meta: string;
  vibe: string;
  thumbnailUri?: string;
};

export type PostResult = {
  id: string;
  title: string;
  tint: string;
  imageUri?: string;
  mediaType?: 'image' | 'video';
  mediaUrl?: string;
  location?: string;
  createdAt?: string;
  likesCount?: number;
  commentsCount?: number;
  subtitle?: string;
};

export type TagResult = {
  id: string;
  tag: string;
  posts: string;
  pulse: string;
};

export type SearchResultsByType = {
  accounts: AccountResult[];
  posts: PostResult[];
  places: PlaceResult[];
  tags: TagResult[];
};

export type SearchPagination = {
  page: number;
  limit: number;
  hasMore: boolean;
  total: number | null;
};

export type SearchSuggestion = {
  id: string;
  label: string;
  source: 'recent' | 'trending' | 'account' | 'post' | 'place' | 'tag';
  subtitle?: string;
};

export const SEARCH_DEBOUNCE_MS = 350;
export const SEARCH_PAGE_LIMIT = 10;
export const SEARCH_MAX_RECENTS = 20;
export const SEARCH_RECENTS_STORAGE_KEY = '@socialapp/search/recent-searches';
export const MIN_SEARCH_QUERY_LENGTH = 2;

export const searchTabs: SearchTabKey[] = ['For You', 'Accounts', 'Posts', 'Places', 'Tags'];
