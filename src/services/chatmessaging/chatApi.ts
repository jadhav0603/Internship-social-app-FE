import auth from '@react-native-firebase/auth';
import {API_BASE_URL} from '../../config/api';

export type ChatParticipant = {
  id: string;
  firebaseUid: string;
  email: string;
  displayName: string;
  photoURL: string;
};

export type ChatAttachment = {
  url: string;
  mimeType: string;
  fileName: string;
  size: number;
};

export type ChatMessage = {
  id: string;
  conversationId: string;
  sessionId: string;
  senderId: string;
  type: 'text' | 'media' | 'system';
  text: string;
  attachments: ChatAttachment[];
  editedAt: string | null;
  deletedForEveryoneAt: string | null;
  deletedForEveryoneBy: string | null;
  deletedForSelfAt: string | null;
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
  createdAt: string;
  updatedAt: string;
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
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: options.method || 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  const payload = (await response.json()) as ApiResponse<T>;

  if (!response.ok || !payload.success || payload.data === undefined) {
    throw new Error(payload.message || 'Chat request failed.');
  }

  return payload.data;
};

export const fetchChatUsers = () => callChatApi<ChatDirectoryUser[]>('/chat/users');

export const fetchConversations = () =>
  callChatApi<{items: ChatConversationSummary[]; nextCursor: string | null}>('/chat/conversations');

export const ensureConversation = (participantUserId: string) =>
  callChatApi<ChatConversationSummary>('/chat/conversations', {
    method: 'POST',
    body: {participantUserId},
  });

export const fetchConversationDetail = (conversationId: string) =>
  callChatApi<ChatConversationDetail>(`/chat/conversations/${conversationId}`);

export const sendChatMessage = (
  conversationId: string,
  body: {text?: string; attachments?: ChatAttachment[]; type?: 'text' | 'media'},
) =>
  callChatApi<{session: ChatSession; message: ChatMessage}>(`/chat/conversations/${conversationId}/messages`, {
    method: 'POST',
    body,
  });
