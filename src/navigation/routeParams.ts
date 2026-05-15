export type ProfileRouteParams = {
  userId?: string;
  firebaseUid?: string;
  displayName?: string;
  username?: string;
  source?: 'internal' | 'search' | 'deep_link';
} | undefined;

export type PostsRouteParams = {
  source?: 'profile' | 'post' | 'shared';
  origin?: 'search';
  userId?: string;
  firebaseUid?: string;
  initialPostId?: string;
  initialCommentId?: string;
  filter?: 'all' | 'images' | 'videos';
  title?: string;
  displayName?: string;
} | undefined;

export type FriendsListRouteParams = {
  userId?: string;
  type: 'friends' | 'mutual';
  title?: string;
};

export type SearchResultsSource = 'tag' | 'location';

export type SearchResultsRouteParams = {
  source: SearchResultsSource;
  value: string;
  title?: string;
  initialPostId?: string;
};

export type ReelsRouteParams = {
  source?: 'shared';
  focusReelId?: string;
  sharedReel?: {
    postId?: string;
    videoUrl: string;
    thumbnailUrl?: string;
    senderId?: string;
    senderName: string;
  };
} | undefined;

export type PostFeedSourceConfig =
  | {
      type: 'profile';
      userId?: string;
      postId?: string;
    }
  | {
      type: 'post';
      postId: string;
    }
  | {
      type: 'shared';
      postId: string;
    }
  | {
      type: 'tag';
      value: string;
      postId?: string;
    }
  | {
      type: 'location';
      value: string;
      postId?: string;
    };
