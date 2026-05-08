import {io, type Socket} from 'socket.io-client';
import {SOCKET_BASE_URL} from '../../config/api';
import {
  type ChatAttachment,
  type ChatConversationDetail,
  type ChatConversationSummary,
  type ChatMessage,
  type ChatSession,
} from './chatApi';

export type RealtimeMessagePayload = {
  conversationId: string;
  conversation: ChatConversationSummary;
  session: ChatSession;
  message: ChatMessage;
};

export type TypingPayload = {
  conversationId: string;
  isTyping: boolean;
  user: {
    id: string;
    firebaseUid: string;
    displayName: string;
    email: string;
    photoURL: string;
  };
};

export type MessageStatusPayload = {
  conversationId: string;
  messageId?: string | null;
  status: 'sent' | 'received' | 'seen';
  deliveredAt?: string | null;
  seenAt?: string | null;
  userId?: string | null;
};

export type ConversationUpdatePayload = {
  conversationId: string;
  conversation: ChatConversationSummary;
};

export const connectChatSocket = (token: string) =>
  io(SOCKET_BASE_URL, {
    transports: ['websocket', 'polling'],
    auth: {token},
    reconnection: true,
    withCredentials: true,
  });

export const joinConversationRoom = (socket: Socket, conversationId: string) =>
  new Promise<ChatConversationDetail>((resolve, reject) => {
    socket.emit('chat:join', {conversationId}, (response: {success: boolean; data?: ChatConversationDetail; message?: string}) => {
      if (!response?.success || !response.data) {
        reject(new Error(response?.message || 'Failed to join the conversation.'));
        return;
      }

      resolve(response.data);
    });
  });

export const leaveConversationRoom = (socket: Socket, conversationId: string) => {
  socket.emit('chat:leave', {conversationId});
};

export const emitTypingState = (socket: Socket, conversationId: string, isTyping: boolean) => {
  socket.emit('chat:typing', {conversationId, isTyping});
};

export const emitReadState = (
  socket: Socket,
  conversationId: string,
  readAt = new Date().toISOString(),
) => {
  socket.emit('chat:read', {conversationId, readAt});
};

export const sendRealtimeMessage = (
  socket: Socket,
  payload: {
    conversationId: string;
    text?: string;
    attachments?: ChatAttachment[];
    type?: 'text' | 'media' | 'image' | 'emoji';
  },
) =>
  new Promise<RealtimeMessagePayload>((resolve, reject) => {
    socket.emit(
      'chat:message:send',
      payload,
      (response: {success: boolean; data?: RealtimeMessagePayload; message?: string}) => {
        if (!response?.success || !response.data) {
          reject(new Error(response?.message || 'Failed to send the message.'));
          return;
        }

        resolve(response.data);
      },
    );
  });
