// ─────────────────────────────────────────────
//  Global TypeScript types for the Social App
// ─────────────────────────────────────────────

export interface User {
  id: string;
  firebaseUid?: string;
  username: string;
  displayName: string;
  avatarUrl: string;
  isVerified?: boolean;
}

export interface PublicUser {
  id: string;
  displayName: string;
  email?: string;
  photoURL?: string;
  firebaseUid?: string;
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

export type MediaResourceType = 'image' | 'video';
export type PostType = 'text' | MediaResourceType;

export interface PostMedia {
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

export interface TextPostStyle {
  backgroundColor: string;
  textColor: string;
  fontStyle?: 'normal' | 'italic';
  fontWeight?: '400' | '500' | '600' | '700';
  fontSize?: number;
}

export interface Post {
  id: string;
  user: User;
  postType: PostType;
  location?: string;
  hashtags?: string[];
  imageUrl?: string;
  mediaUrl?: string;
  mediaType?: MediaResourceType;
  thumbnailUrl?: string;
  media?: PostMedia;
  caption: string;
  likesCount: number;
  commentsCount: number;
  savesCount?: number;
  sharesCount: number;
  isLiked: boolean;
  isBookmarked: boolean;
  isActive?: boolean;
  textStyle?: TextPostStyle;
  createdAt: string;
  privacy?: 'public' | 'friends' | 'private';
  aspectRatio?: number; // width/height — defaults to 1 (square)
}

export interface LikeUserPreview {
  id: string;
  name: string;
  photoURL?: string;
}

export interface LikeSummary {
  totalLikes: number;
  likedByCurrentUser: boolean;
  likedUserNames: string[];
  likedUsers: LikeUserPreview[];
}

export interface LikeItem {
  id: string;
  targetType: 'post' | 'comment';
  targetId: string;
  user: PublicUser | null;
  userId: string;
  createdAt: string;
  updatedAt: string;
}

// ─── Mention ───────────────────────────────────────────────────────────────
export interface MentionUser {
  id: string;
  displayName: string;
  photoURL?: string | null;
}

export interface CommentPermissions {
  canEdit: boolean;
  canDelete: boolean;
  canModerate: boolean;
  canReply: boolean;
}

export interface CommentReplyTarget {
  commentId: string;
  user: PublicUser | null;
  isDeleted: boolean;
}

export interface CommentItem {
  id: string;
  postId: string;
  parentId: string | null;
  text: string;
  originalText?: string;
  author: PublicUser | null;
  mentionedUserIds: string[];
  mentions: MentionUser[];
  mentionedNames: string[];
  likesCount: number;
  likeSummary: LikeSummary;
  isLiked: boolean;
  repliesCount: number;
  reportCount: number;
  isEdited: boolean;
  isDeleted: boolean;
  deletedAt?: string | null;
  isPinned: boolean;
  state: string;
  replyingTo: CommentReplyTarget | null;
  permissions: CommentPermissions;
  createdAt: string;
  updatedAt: string;
}

export interface PaginatedCommentsResponse {
  items: CommentItem[];
  page: number;
  limit: number;
  total: number;
  hasMore: boolean;
}

export interface CommentRepliesResponse extends PaginatedCommentsResponse {
  parentComment: CommentItem;
}

export interface CommentContextResponse {
  postId: string;
  topLevelCommentId: string;
  topLevelComment: CommentItem;
  targetComment: CommentItem;
}

export interface TargetLikesResponse {
  targetType: 'post' | 'comment';
  targetId: string;
  likeSummary: LikeSummary;
  likedUsers: LikeUserPreview[];
  items: LikeItem[];
  page: number;
  limit: number;
  total: number;
  hasMore: boolean;
}

export interface ToggleLikeResponse {
  action: 'liked' | 'unliked';
  likeSummary: LikeSummary;
}

export type TabName = 'Home' | 'Search' | 'Add' | 'Reels' | 'Profile';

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
  postType?: PostType;
  location?: string;
  media?: CreatePostMediaPayload;
  textStyle?: TextPostStyle;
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
