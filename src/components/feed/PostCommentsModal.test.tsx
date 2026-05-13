import auth from '@react-native-firebase/auth';
import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { socialApi } from '../../api/socialApi';
import { type BackendUser } from '../../services/backendAuth';
import { type CommentItem, type Post } from '../../types';
import { getCachedProfile } from '../../services/profile';
import { PostCommentsModal } from './PostCommentsModal';

jest.mock('../../api/socialApi', () => ({
  socialApi: {
    getPostComments: jest.fn(),
    createPostComment: jest.fn(),
    getCommentReplies: jest.fn(),
    getCommentContext: jest.fn(),
    replyToComment: jest.fn(),
    updateComment: jest.fn(),
    toggleCommentLike: jest.fn(),
    deleteComment: jest.fn(),
    pinComment: jest.fn(),
  },
}));

jest.mock('../../services/profile', () => ({
  getCachedProfile: jest.fn(),
  getMyProfile: jest.fn(),
  setCachedProfile: jest.fn(),
}));

jest.mock('./SocialAvatar', () => {
  const ReactModule = require('react');
  const { View } = require('react-native');

  return {
    SocialAvatar: () => ReactModule.createElement(View, null),
  };
});

jest.mock('./MentionSuggestionList', () => {
  const ReactModule = require('react');
  const { View } = require('react-native');

  return {
    MentionSuggestionList: () => ReactModule.createElement(View, null),
  };
});

const mockMentionComposerState = {
  text: '',
  onTextChange: jest.fn(),
  mentionQuery: '',
  mentionedUsers: [],
  suggestions: [],
  searching: false,
  insertMention: jest.fn(),
  clearComposer: jest.fn(),
};

jest.mock('../../hooks/useMentionComposer', () => ({
  useMentionComposer: () => mockMentionComposerState,
}));

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 20, left: 0, right: 0, bottom: 0 },
};

const socialApiMock = socialApi as jest.Mocked<typeof socialApi>;
const getCachedProfileMock = getCachedProfile as jest.MockedFunction<
  typeof getCachedProfile
>;

const createPost = (overrides: Partial<Post> = {}): Post => ({
  id: 'post-1',
  user: {
    id: 'post-owner',
    firebaseUid: 'post-owner-firebase',
    username: 'postowner',
    displayName: 'Post Owner',
    avatarUrl: '',
    isVerified: false,
  },
  postType: 'video',
  caption: 'Video post',
  likesCount: 0,
  commentsCount: 1,
  sharesCount: 0,
  isLiked: false,
  isBookmarked: false,
  createdAt: '2026-05-13T10:00:00.000Z',
  ...overrides,
});

const createComment = (overrides: Partial<CommentItem> = {}): CommentItem => ({
  id: 'comment-1',
  postId: 'post-1',
  parentId: null,
  text: 'Test comment',
  originalText: 'Test comment',
  author: {
    id: 'comment-author',
    displayName: 'Comment Author',
    email: 'comment@author.com',
    firebaseUid: 'comment-author-firebase',
    photoURL: '',
    isVerified: false,
  },
  mentionedUserIds: [],
  mentions: [],
  mentionedNames: [],
  likesCount: 0,
  likeSummary: {
    totalLikes: 0,
    likedByCurrentUser: false,
    likedUserNames: [],
    likedUsers: [],
  },
  isLiked: false,
  repliesCount: 0,
  reportCount: 0,
  isEdited: false,
  isDeleted: false,
  deletedAt: null,
  isPinned: false,
  state: 'visible',
  replyingTo: null,
  permissions: {
    canEdit: false,
    canDelete: false,
    canModerate: false,
    canReply: true,
  },
  createdAt: '2026-05-13T10:00:00.000Z',
  updatedAt: '2026-05-13T10:00:00.000Z',
  ...overrides,
});

const flushPromises = () =>
  new Promise<void>(resolve => {
    setTimeout(() => resolve(), 0);
  });

describe('PostCommentsModal', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    getCachedProfileMock.mockReturnValue({
      id: 'viewer-1',
      displayName: 'Viewer',
      email: 'viewer@example.com',
      photoURL: '',
      firebaseUid: 'viewer-firebase',
      username: 'viewer',
      fcmToken: '',
      provider: 'password',
      emailVerified: true,
      lastLoginAt: '2026-05-01T00:00:00.000Z',
      createdAt: '2026-05-01T00:00:00.000Z',
      updatedAt: '2026-05-01T00:00:00.000Z',
    } as BackendUser);

    const currentUser = auth().currentUser;

    if (!currentUser) {
      throw new Error('Expected mocked Firebase user to exist in tests.');
    }

    Object.assign(currentUser, {
      uid: 'viewer-firebase',
      email: 'viewer@example.com',
      displayName: 'Viewer',
      photoURL: '',
      getIdToken: jest.fn(() => Promise.resolve('token')),
    });

    socialApiMock.getPostComments.mockResolvedValue({
      items: [createComment()],
      page: 1,
      limit: 15,
      total: 1,
      hasMore: false,
    });
  });

  const renderModal = async (post: Post) => {
    let renderer: ReactTestRenderer.ReactTestRenderer;

    await act(async () => {
      renderer = ReactTestRenderer.create(
        <SafeAreaProvider initialMetrics={metrics}>
          <PostCommentsModal
            visible
            post={post}
            onClose={jest.fn()}
            onPostUpdate={jest.fn()}
          />
        </SafeAreaProvider>,
      );
      await flushPromises();
    });

    return renderer!;
  };

  it('hides pin action for non-owners even on video posts', async () => {
    const renderer = await renderModal(createPost());
    const root = renderer.root;

    await act(async () => {
      root
        .findByProps({ testID: 'comment-menu-button-comment-1' })
        .props.onPress();
    });

    expect(root.findAllByProps({ testID: 'comment-action-pin' })).toHaveLength(
      0,
    );

    await act(async () => {
      renderer.unmount();
    });
  });

  it('shows pin action for the post owner on top-level comments', async () => {
    const renderer = await renderModal(
      createPost({
        user: {
          id: 'viewer-1',
          firebaseUid: 'viewer-firebase',
          username: 'viewer',
          displayName: 'Viewer',
          avatarUrl: '',
          isVerified: false,
        },
      }),
    );
    const root = renderer.root;

    await act(async () => {
      root
        .findByProps({ testID: 'comment-menu-button-comment-1' })
        .props.onPress();
    });

    expect(
      root.findAllByProps({ testID: 'comment-action-pin' }).length,
    ).toBeGreaterThan(0);

    await act(async () => {
      renderer.unmount();
    });
  });

  it('does not show pin action for replies even for the post owner', async () => {
    socialApiMock.getPostComments.mockResolvedValueOnce({
      items: [createComment({ id: 'reply-1', parentId: 'parent-1' })],
      page: 1,
      limit: 15,
      total: 1,
      hasMore: false,
    });

    const renderer = await renderModal(
      createPost({
        user: {
          id: 'viewer-1',
          firebaseUid: 'viewer-firebase',
          username: 'viewer',
          displayName: 'Viewer',
          avatarUrl: '',
          isVerified: false,
        },
      }),
    );
    const root = renderer.root;

    await act(async () => {
      root
        .findByProps({ testID: 'comment-menu-button-reply-1' })
        .props.onPress();
    });

    expect(root.findAllByProps({ testID: 'comment-action-pin' })).toHaveLength(
      0,
    );

    await act(async () => {
      renderer.unmount();
    });
  });
});
