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
  hashtags?: string[];
  imageUrl?: string;
  mediaUrl?: string;
  mediaType?: 'image' | 'video';
  thumbnailUrl?: string;
  caption: string;
  likesCount: number;
  commentsCount: number;
  sharesCount: number;
  isLiked: boolean;
  isBookmarked: boolean;
  createdAt: string;
  privacy?: 'public' | 'friends' | 'private';
  aspectRatio?: number; // width/height — defaults to 1 (square)
}

export type TabName = 'Home' | 'Search' | 'Add' | 'Reels' | 'Profile';

export type MediaResourceType = 'image' | 'video';

export interface UploadSignatureResponse {
  apiKey: string;
  cloudName: string;
  folder: string;
  resourceType: MediaResourceType;
  signature: string;
  timestamp: number;
  uploadUrl: string;
}

export interface LocalMediaDraft {
  uri: string;
  name: string;
  type: string;
  width?: number;
  height?: number;
  duration?: number;
  size?: number;
}

export interface CreatePostMediaPayload {
  resourceType: MediaResourceType;
  secureUrl: string;
  publicId: string;
  thumbnailUrl?: string;
  format?: string;
  width?: number;
  height?: number;
  duration?: number;
  bytes?: number;
}

export interface CreatePostPayload {
  caption: string;
  location?: string;
  media?: CreatePostMediaPayload;
  mediaUrl?: string;
  mediaType?: MediaResourceType;
  privacy?: 'public' | 'friends' | 'private';
}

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
