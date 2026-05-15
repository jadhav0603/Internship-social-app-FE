import auth from '@react-native-firebase/auth';
import axios, {AxiosInstance} from 'axios';
import {createApiAxiosClients, requestWithAxiosFallback} from './apiClient';
import {
  CommentItem,
  CommentContextResponse,
  CommentRepliesResponse,
  MentionUser,
  PaginatedCommentsResponse,
  TargetLikesResponse,
  ToggleLikeResponse,
} from '../types';

type ApiEnvelope<T> = {
  success: boolean;
  message?: string;
  data: T;
};

type UserDirectoryResponse = {
  items: Array<{
    id: string;
    firebaseUid?: string;
    displayName?: string;
    email?: string;
    photoURL?: string;
  }>;
};

const attachAuthToken = (client: AxiosInstance) => {
  client.interceptors.request.use(async config => {
    const currentUser = auth().currentUser;
  
    if (currentUser) {
    const token = await currentUser.getIdToken();
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  });
};

const socialClients = createApiAxiosClients(attachAuthToken);

const normalizeApiError = (error: unknown, fallbackMessage: string) => {
  if (axios.isAxiosError(error)) {
    const responseMessage = (error.response?.data as {message?: string} | undefined)?.message;
    return new Error(responseMessage || error.message || fallbackMessage);
  }

  if (error instanceof Error) {
    return error;
  }

  return new Error(fallbackMessage);
};

const unwrap = async <T>(
  request: (client: AxiosInstance) => Promise<{data: ApiEnvelope<T>}>,
): Promise<T> => {
  try {
    const response = await requestWithAxiosFallback(socialClients, request);

    if (!response.data?.success) {
      throw new Error(response.data?.message || 'Request failed.');
    }

    return response.data.data;
  } catch (error) {
    throw normalizeApiError(error, 'Something went wrong while talking to the server.');
  }
};

export const socialApi = {
  togglePostLike: async (postId: string): Promise<ToggleLikeResponse> => {
    const data = await unwrap<{action: 'liked' | 'unliked'; likeSummary: ToggleLikeResponse['likeSummary']}>(
      client => client.post(`/posts/${postId}/like`),
    );

    return {
      action: data.action,
      likeSummary: data.likeSummary,
    };
  },

  getPostLikes: (postId: string, page: number = 1, limit: number = 30) =>
    unwrap<TargetLikesResponse>(
      client => client.get(`/posts/${postId}/likes`, {
        params: {page, limit},
      }),
    ),

  getPostComments: (
    postId: string,
    page: number = 1,
    limit: number = 15,
  ) =>
    unwrap<PaginatedCommentsResponse>(
      client => client.get(`/posts/${postId}/comments`, {
        params: {page, limit},
      }),
    ),

  createPostComment: (postId: string, text: string, mentionedUserIds: string[] = []) =>
    unwrap<{comment: CommentItem}>(
      client => client.post(`/posts/${postId}/comments`, {
        text,
        mentionedUserIds,
      }),
    ),

  getCommentReplies: (
    commentId: string,
    page: number = 1,
    limit: number = 10,
  ) =>
    unwrap<CommentRepliesResponse>(
      client => client.get(`/comments/${commentId}/replies`, {
        params: {page, limit},
      }),
    ),

  getCommentContext: (commentId: string) =>
    unwrap<CommentContextResponse>(
      client => client.get(`/comments/${commentId}/context`),
    ),

  replyToComment: (commentId: string, text: string, mentionedUserIds: string[] = []) =>
    unwrap<{comment: CommentItem}>(
      client => client.post(`/comments/${commentId}/replies`, {
        text,
        mentionedUserIds,
      }),
    ),

  updateComment: (commentId: string, text: string, mentionedUserIds: string[] = []) =>
    unwrap<{comment: CommentItem}>(
      client => client.patch(`/comments/${commentId}`, {
        text,
        mentionedUserIds,
      }),
    ),

  toggleCommentLike: async (commentId: string): Promise<ToggleLikeResponse> => {
    const data = await unwrap<{action: 'liked' | 'unliked'; likeSummary: ToggleLikeResponse['likeSummary']}>(
      client => client.post(`/comments/${commentId}/like`),
    );

    return {
      action: data.action,
      likeSummary: data.likeSummary,
    };
  },

  deleteComment: (commentId: string) =>
    unwrap<{comment: CommentItem}>(
      client => client.delete(`/comments/${commentId}`),
    ),

  pinComment: (commentId: string, isPinned: boolean) =>
    unwrap<{comment: CommentItem}>(
      client => client.post(`/comments/${commentId}/pin`, {
        isPinned,
      }),
    ),


  toggleSavePost: async (postId: string) => {
    const data = await unwrap<{isBookmarked: boolean; action: 'saved' | 'unsaved'; savesCount: number}>(
      client => client.post(`/posts/${postId}/save`),
    );
    return data;
  },

  getProfiles: async () => {
    const data = await unwrap<UserDirectoryResponse>(
      client => client.get('/friends/directory', {
        params: {limit: 30},
      }),
    );

    return data.items.map(item => ({
      id: item.id,
      firebaseUid: item.firebaseUid,
      username: item.displayName || item.email || 'Unknown user',
      displayName: item.displayName || item.email || 'Unknown user',
      avatarUrl: item.photoURL || '',
      isVerified: false,
    }));
  },
  /**
   * Search users for @mention autocomplete.
   * @param query  The text typed after '@'
   * @param limit  Max results (default 8, max 20)
   */
  searchMentionUsers: (query: string, limit = 8) =>
    unwrap<MentionUser[]>(
      client => client.get('/users/mention-search', {
        params: {q: query, limit},
      }),
    ),

  getMyProfile: () =>
    unwrap<{
      id: string;
      firebaseUid: string;
      displayName: string;
      photoURL: string;
      email: string;
    }>(client => client.get('/profile/me')),
};
