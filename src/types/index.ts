// ─────────────────────────────────────────────
//  Global TypeScript types for the Social App
// ─────────────────────────────────────────────

export interface User {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string;
  isVerified?: boolean;
}

export interface Story {
  id: string;
  user: User;
  isViewed: boolean;
  isOwn?: boolean;
  previewUrl: string;
  hasActiveStory: boolean;
}

export interface Post {
  id: string;
  user: User;
  location?: string;
  imageUrl: string;
  caption: string;
  likesCount: number;
  commentsCount: number;
  sharesCount: number;
  isLiked: boolean;
  isBookmarked: boolean;
  createdAt: string;
  aspectRatio?: number; // width/height — defaults to 1 (square)
}

export type TabName = 'Home' | 'Search' | 'Add' | 'Reels' | 'Profile';

export interface FeedState {
  posts: Post[];
  isLoading: boolean;
  isRefreshing: boolean;
  hasMore: boolean;
  page: number;
}

export interface ApiResponse<T> {
  data: T;
  success: boolean;
  message?: string;
}
