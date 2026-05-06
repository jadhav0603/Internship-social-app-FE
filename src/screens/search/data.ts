export type SearchTabKey = 'For You' | 'Accounts' | 'Posts' | 'Places' | 'Tags';
export type SearchApiType = '' | 'users' | 'posts' | 'places' | 'tags';

export type AccountResult = {
  id: string;
  name: string;
  handle: string;
  followers: string;
  posts: string;
  bio: string;
  accent: string;
  avatarUri?: string;
  verified?: boolean;
};

export type ExploreCollection = {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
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
export const SEARCH_MAX_RECENTS = 8;
export const SEARCH_RECENTS_STORAGE_KEY = '@socialapp/search/recent-searches';

export const searchTabs: SearchTabKey[] = ['For You', 'Accounts', 'Posts', 'Places', 'Tags'];
export const searchTabApiTypeMap: Record<SearchTabKey, SearchApiType> = {
  'For You': '',
  Accounts: 'users',
  Posts: 'posts',
  Places: 'places',
  Tags: 'tags',
};

export const fallbackRecentSearches = [
  'sunset portraits',
  '@riya.journal',
  'weekend getaways',
  '#streetfood',
];

export const trendingSearches = [
  'monsoon cafe reels',
  '#summerescape',
  '@cityframes.studio',
  'late night food spots',
  'weekend creators near me',
];

export const exploreCollections: ExploreCollection[] = [
  {
    id: 'exp-1',
    title: 'Creators Near You',
    subtitle: 'Fresh accounts posting travel diaries, moodboards, and city reels.',
    badge: 'Local',
  },
  {
    id: 'exp-2',
    title: 'Trending Conversations',
    subtitle: 'Topics gaining momentum across posts, tags, and discovery threads.',
    badge: 'Live',
  },
  {
    id: 'exp-3',
    title: 'Hidden Places',
    subtitle: 'Quiet cafes, work corners, and staycation spots saved by your circle.',
    badge: 'Curated',
  },
];

export const accountResults: AccountResult[] = [
  {
    id: 'acc-1',
    name: 'Aarav Lens',
    handle: '@aaravlens',
    followers: '18.2K followers',
    posts: '245 posts',
    bio: 'Street photographer sharing warm city stories and late-night edits.',
    accent: '#6FA9FF',
  },
  {
    id: 'acc-2',
    name: 'Naina Trails',
    handle: '@nainatrails',
    followers: '9.7K followers',
    posts: '120 posts',
    bio: 'Weekend hikes, journal-style captions, and mountain cafe reviews.',
    accent: '#2DD4FF',
  },
  {
    id: 'acc-3',
    name: 'Studio Saanvi',
    handle: '@studiosaanvi',
    followers: '24.4K followers',
    posts: '318 posts',
    bio: 'Design snippets, behind-the-scenes process, and bold visual references.',
    accent: '#8FD3A6',
  },
];

export const postResults: PostResult[] = [
  {id: 'post-1', title: 'Sunlit Alley', tint: '#355C7D'},
  {id: 'post-2', title: 'Cafe Corners', tint: '#6C5B7B'},
  {id: 'post-3', title: 'Skyline Notes', tint: '#C06C84'},
  {id: 'post-4', title: 'Weekend Board', tint: '#F67280'},
  {id: 'post-5', title: 'Waves & Wind', tint: '#4ECDC4'},
  {id: 'post-6', title: 'Slow Mornings', tint: '#FFB347'},
];

export const placeResults: PlaceResult[] = [
  {
    id: 'place-1',
    name: 'Blue Tokai Corner',
    meta: 'Bengaluru, India',
    vibe: 'Coffee, worktables, indie crowd',
  },
  {
    id: 'place-2',
    name: 'Cubbon Walks',
    meta: 'Bengaluru, India',
    vibe: 'Morning runs, foliage, candid portraits',
  },
  {
    id: 'place-3',
    name: 'Bandstand Point',
    meta: 'Mumbai, India',
    vibe: 'Sunsets, sea breeze, creator meetups',
  },
];

export const tagResults: TagResult[] = [
  {id: 'tag-1', tag: '#cityframes', posts: '14.8K posts', pulse: 'Hot now'},
  {id: 'tag-2', tag: '#coffeediaries', posts: '8.1K posts', pulse: 'Popular'},
  {id: 'tag-3', tag: '#weekendsoft', posts: '5.4K posts', pulse: 'Rising'},
];
