import auth from '@react-native-firebase/auth';
import {API_BASE_URL} from '../../config/api';
import {API_UPLOAD_TIMEOUT_MS, fetchApiWithFallback, markNonRetryable} from '../../api/apiClient';

export type ChatParticipant = {
  id: string;
  firebaseUid: string;
  email: string;
  displayName: string;
  photoURL: string;
};

export type ChatAttachment = {
  kind?: 'image' | 'video' | 'file';
  url: string;
  thumbnailUrl?: string;
  mimeType: string;
  fileName: string;
  size: number;
  width?: number | null;
  height?: number | null;
  duration?: number | null;
  publicId?: string;
  resourceType?: string;
};

export type SharedContentPayload = {
  contentType: 'post' | 'reel' | 'profile';
  postId?: string;
  contentId?: string;
  thumbnailUrl?: string;
  mediaUrl?: string;
  caption?: string;
  authorName?: string;
  authorAvatar?: string;
  authorId?: string;
  userId?: string;
  username?: string;
  name?: string;
  profilePhoto?: string;
  bio?: string;
  postUrl?: string;
  deepLink?: string;
};

export type ChatMessage = {
  id: string;
  conversationId: string;
  sessionId: string;
  senderId: string;
  clientMessageId?: string | null;
  type: 'text' | 'media' | 'image' | 'emoji' | 'system' | 'shared_content';
  text: string;
  attachments: ChatAttachment[];
  sharedContent?: SharedContentPayload | null;
  isActive?: boolean;
  editedAt: string | null;
  deletedForEveryoneAt: string | null;
  deletedForEveryoneBy: string | null;
  deletedForSelfAt: string | null;
  deliveryStatus?: 'sending' | 'sent' | 'received' | 'seen' | 'failed';
  deliveredAt?: string | null;
  seenAt?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ChatMessagePreview = {
  messageId: string;
  sessionId: string | null;
  senderId: string | null;
  type: string;
  textPreview: string;
  createdAt: string;
};

export type ChatConversationSummary = {
  id: string;
  conversationKey: string;
  participants: ChatParticipant[];
  otherParticipant: ChatParticipant;
  lastMessage: ChatMessagePreview | null;
  unreadCount: number;
  isVisible: boolean;
  clearedAt: string | null;
  isPinned?: boolean;
  isMutedMessages?: boolean;
  isMutedCalls?: boolean;
  isPending?: boolean;
  participantUserId?: string | null;
  otherParticipantLastReadAt?: string | null;
  otherParticipantLastDeliveredAt?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ChatPinConversationResult = {
  conversationId: string;
  isPinned: boolean;
};

export type ChatMuteConversationResult = {
  conversationId: string;
  isMutedMessages: boolean;
};

export type ChatSession = {
  id: string;
  conversationId: string;
  createdBy: string;
  title: string;
  messageCount: number;
  lastMessageAt: string | null;
  lastMessageId: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ChatDirectoryUser = {
  id: string;
  firebaseUid: string;
  email: string;
  displayName: string;
  photoURL: string;
  existingConversationId: string | null;
  lastLoginAt: string;
};

export type ChatConversationDetail = {
  conversation: ChatConversationSummary;
  messages: {
    items: ChatMessage[];
    nextCursor: string | null;
  };
  sessions: {
    items: ChatSession[];
    nextCursor: string | null;
  };
  readState?: {
    updated: boolean;
    lastReadAt: string;
  };
};

export type ChatUploadAsset = {
  uri: string;
  fileName: string;
  type: string;
};

type ApiResponse<T> = {
  success: boolean;
  message?: string;
  data?: T;
};

const getAuthToken = async () => {
  const currentUser = auth().currentUser;

  if (!currentUser) {
    throw new Error('You need to be signed in to use chat.');
  }

  return currentUser.getIdToken();
};

const callChatApi = async <T>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
    body?: Record<string, unknown>;
  } = {},
): Promise<T> => {
  const token = await getAuthToken();
  const response = await fetchApiWithFallback(path, {
    method: options.method || 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  const payload = (await response.json()) as ApiResponse<T>;

  if (!response.ok || !payload.success || payload.data === undefined) {
    throw markNonRetryable(new Error(payload.message || 'Chat request failed.'));
  }

  return payload.data;
};

export const uploadChatImages = async (
  files: ChatUploadAsset[],
  onProgress?: (progress: number) => void,
) => {
  const token = await getAuthToken();
  const formData = new FormData();

  files.forEach((file, index) => {
    formData.append('files', {
      uri: file.uri,
      name: file.fileName || `image-${index}.jpg`,
      type: file.type || 'image/jpeg',
    } as any);
  });

  return new Promise<ChatAttachment[]>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.timeout = API_UPLOAD_TIMEOUT_MS;
    xhr.open('POST', `${API_BASE_URL}/chat/media`);
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    xhr.upload.onprogress = event => {
      if (!event.lengthComputable || !onProgress) {
        return;
      }

      onProgress(event.loaded / event.total);
    };
    xhr.onerror = () => reject(new Error('Image upload failed.'));
    xhr.ontimeout = () => reject(new Error('Image upload timed out.'));
    xhr.onload = () => {
      try {
        const response = JSON.parse(xhr.responseText) as ApiResponse<{
          attachments: ChatAttachment[];
        }>;

        if (xhr.status < 200 || xhr.status >= 300 || !response.success) {
          reject(new Error(response.message || 'Image upload failed.'));
          return;
        }

        resolve(response.data?.attachments || []);
      } catch {
        reject(new Error('Unable to read the upload response.'));
      }
    };
    xhr.send(formData);
  });
};

export const fetchChatUsers = () =>
  callChatApi<{
    items?: Array<{
      id: string;
      firebaseUid?: string;
      displayName: string;
      email: string;
      photoURL: string;
      lastLoginAt?: string;
    }>;
  }>('/chat/users?limit=50').then(data =>
    (Array.isArray(data) ? data : data.items || []).map((item: any) => ({
      id: item.id,
      firebaseUid: item.firebaseUid || '',
      email: item.email,
      displayName: item.displayName,
      photoURL: item.photoURL,
      existingConversationId: null,
      lastLoginAt: item.lastLoginAt || '',
    })),
  );

export const fetchConversations = () =>
  callChatApi<{items: ChatConversationSummary[]; nextCursor: string | null}>(
    '/chat/conversations',
  );

export const ensureConversation = (participantUserId: string) =>
  callChatApi<ChatConversationSummary>('/chat/conversations', {
    method: 'POST',
    body: {participantUserId},
  });

export const fetchConversationDetail = (conversationId: string) =>
  callChatApi<ChatConversationDetail>(`/chat/conversations/${conversationId}`);

export const sendChatMessage = (
  conversationId: string,
  body: {
    text?: string;
    attachments?: ChatAttachment[];
    type?: 'text' | 'media' | 'image' | 'emoji' | 'shared_content';
    participantUserId?: string;
  },
) =>
  callChatApi<{session: ChatSession; message: ChatMessage}>(
    `/chat/conversations/${conversationId}/messages`,
    {
      method: 'POST',
      body,
    },
  );

export const pinConversation = (conversationId: string) =>
  callChatApi<ChatPinConversationResult>(`/chat/conversations/${conversationId}/pin`, {
    method: 'POST',
  });

export const muteConversation = (conversationId: string, type: 'messages') =>
  callChatApi<ChatMuteConversationResult>(`/chat/conversations/${conversationId}/mute`, {
    method: 'POST',
    body: {type},
  });

export const clearConversation = (conversationId: string) =>
  callChatApi<void>(`/chat/conversations/${conversationId}/clear`, {
    method: 'DELETE',
  });

export const deleteConversation = (conversationId: string) =>
  callChatApi<void>(`/chat/conversations/${conversationId}/delete`, {
    method: 'DELETE',
  });

export const deleteConversationMessages = (
  conversationId: string,
  body: {
    messageIds: string[];
    scope: 'self' | 'everyone';
  },
) =>
  callChatApi<{
    conversationId: string;
    scope: 'self' | 'everyone';
    messageIds: string[];
    messages: ChatMessage[];
  }>(`/chat/conversations/${conversationId}/messages/delete`, {
    method: 'POST',
    body,
  });

export type ShareContentResult = {
  results: Array<{
    recipientUserId: string;
    conversationId: string;
    messageId: string;
    success: boolean;
    message?: string;
  }>;
  sharesCount: number;
};

export const shareContentToChats = (body: {
  recipientUserIds: string[];
  sharedContent: SharedContentPayload;
}) =>
  callChatApi<ShareContentResult>('/chat/share-content', {
    method: 'POST',
    body: {
      recipientUserIds: body.recipientUserIds,
      contentType: body.sharedContent?.contentType,
      postId: body.sharedContent?.postId || body.sharedContent?.contentId,
      sharedContent: body.sharedContent,
    },
  });
