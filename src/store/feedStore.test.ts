import {
  applySyncedPostState,
  extractSyncedPostState,
  useFeedStore,
} from './feedStore';
import { type Post } from '../types';

const createPost = (overrides: Partial<Post> = {}): Post => ({
  id: 'post-1',
  user: {
    id: 'user-1',
    username: 'user1',
    displayName: 'User 1',
    avatarUrl: '',
    isVerified: false,
  },
  postType: 'image',
  caption: 'Caption',
  likesCount: 0,
  commentsCount: 0,
  sharesCount: 0,
  isLiked: false,
  isBookmarked: false,
  createdAt: '2026-05-13T10:00:00.000Z',
  ...overrides,
});

const resetFeedStore = () => {
  useFeedStore.setState({
    posts: [],
    syncedPostsById: {},
    isLoading: false,
    isRefreshing: false,
    hasMore: true,
    nextCursor: null,
    activeTab: 'Home',
    activePostUrl: null,
  });
};

describe('feedStore post sync', () => {
  beforeEach(() => {
    resetFeedStore();
  });

  it('applies synced post state to later incoming post payloads', () => {
    const store = useFeedStore.getState();

    store.syncPostState('post-1', {
      isLiked: true,
      likesCount: 4,
    });

    store.setPosts([createPost({ likesCount: 1, isLiked: false })], null);

    const syncedPost = useFeedStore.getState().posts[0];
    expect(syncedPost.isLiked).toBe(true);
    expect(syncedPost.likesCount).toBe(4);
  });

  it('stores interaction fields when updating a post in the feed', () => {
    const store = useFeedStore.getState();
    store.setPosts([createPost()], null);

    store.updatePost('post-1', post => ({
      ...post,
      isLiked: true,
      likesCount: 3,
      commentsCount: 2,
    }));

    const state = useFeedStore.getState();
    expect(state.posts[0].isLiked).toBe(true);
    expect(state.syncedPostsById['post-1']).toMatchObject({
      isLiked: true,
      likesCount: 3,
      commentsCount: 2,
    });
  });

  it('exports helpers for merging synced fields onto posts', () => {
    const post = createPost({
      isLiked: true,
      likesCount: 9,
      commentsCount: 5,
      isBookmarked: true,
      sharesCount: 2,
    });

    const syncedState = extractSyncedPostState(post);
    const mergedPost = applySyncedPostState(createPost(), syncedState);

    expect(mergedPost).toMatchObject({
      isLiked: true,
      likesCount: 9,
      commentsCount: 5,
      isBookmarked: true,
      sharesCount: 2,
    });
  });
});
