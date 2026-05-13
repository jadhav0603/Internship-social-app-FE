import auth from '@react-native-firebase/auth';
import {AppState, type AppStateStatus} from 'react-native';
import {io, type Socket} from 'socket.io-client';
import {SOCKET_BASE_URL} from '../../config/api';
import {
  type ChatAttachment,
  type ChatConversationDetail,
  type ChatConversationSummary,
  type ChatMessage,
  type ChatSession,
  fetchConversationDetail,
  fetchConversations,
} from './chatApi';
import {CHAT_SOCKET_EVENTS} from './socketEvents';

export type RealtimeMessagePayload = {
  conversationId: string;
  conversation: ChatConversationSummary;
  session: ChatSession;
  message: ChatMessage;
  meta?: {
    clientMessageId?: string | null;
    sourceSocketId?: string | null;
    emittedAt?: string | null;
  };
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
  clientMessageId?: string | null;
};

export type ConversationUpdatePayload = {
  conversationId: string;
  conversation: ChatConversationSummary;
};

export type MessageUpdatePayload = {
  conversationId: string;
  action: 'edit' | 'delete:self' | 'delete:everyone';
  messageIds: string[];
  actorUserId?: string | null;
  message?: ChatMessage;
  messages?: ChatMessage[];
};

type SocketLifecycleEvent =
  | {type: 'connecting'; attempt?: number}
  | {type: 'connected'; socketId: string; recovered: boolean}
  | {type: 'disconnected'; reason: string}
  | {type: 'connect_error'; message: string}
  | {type: 'reconnect_attempt'; attempt: number};

type ChatSocketEventPayloadMap = {
  'chat:message:new': RealtimeMessagePayload;
  'chat:message:sent': RealtimeMessagePayload;
  'chat:message:status': MessageStatusPayload;
  'chat:message:update': MessageUpdatePayload;
  'chat:conversation:update': ConversationUpdatePayload;
  'chat:typing': TypingPayload;
};

type InboundChatSocketEventName = keyof ChatSocketEventPayloadMap;

type ChatSocketSubscriber<T extends InboundChatSocketEventName> = (
  payload: ChatSocketEventPayloadMap[T],
) => void;

const SOCKET_OPTIONS = {
  transports: ['websocket', 'polling'],
  reconnection: true,
  reconnectionAttempts: 12,
  reconnectionDelay: 1000,
  reconnectionDelayMax: 8000,
  timeout: 20000,
  autoConnect: false,
  forceNew: false,
  withCredentials: true,
};

let socket: Socket | null = null;
let socketInitialized = false;
let appStateListenerBound = false;
let appStateStatus: AppStateStatus = AppState.currentState;
let reconnecting = false;
const joinedConversationIds = new Set<string>();
const eventSubscribers = new Map<
  InboundChatSocketEventName,
  Set<(payload: unknown) => void>
>();
const lifecycleSubscribers = new Set<(event: SocketLifecycleEvent) => void>();

const socketDebug = (_event: string, _details: Record<string, unknown> = {}) => {};

const emitLifecycle = (event: SocketLifecycleEvent) => {
  lifecycleSubscribers.forEach(listener => listener(event));
};

const fanOut = <T extends InboundChatSocketEventName>(
  event: T,
  payload: ChatSocketEventPayloadMap[T],
) => {
  socketDebug('event:received', {event, payload});
  eventSubscribers.get(event)?.forEach(listener => {
    (listener as ChatSocketSubscriber<T>)(payload);
  });
};

const getAuthToken = async (forceRefresh = false) => {
  const currentUser = auth().currentUser;
  if (!currentUser) {
    throw new Error('You need to be signed in to use chat.');
  }

  return currentUser.getIdToken(forceRefresh);
};

const bindAppStateListener = () => {
  if (appStateListenerBound) {
    return;
  }

  AppState.addEventListener('change', async nextState => {
    const wasBackgrounded =
      appStateStatus === 'background' || appStateStatus === 'inactive';
    appStateStatus = nextState;

    if (
      nextState === 'background' ||
      nextState === 'inactive'
    ) {
      if (socket?.connected) {
        socket.disconnect();
      }
      return;
    }

    if (wasBackgrounded && nextState === 'active') {
      try {
        await ensureChatSocketConnected(true);
      } catch (error) {
        socketDebug('appstate:resume:error', {
          message: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }
  });

  appStateListenerBound = true;
};

const bindSocketEvents = (target: Socket) => {
  if (socketInitialized) {
    return;
  }

  target.on('connect', () => {
    const recovered = reconnecting;
    reconnecting = false;
    socketDebug('connect', {
      recovered,
      joinedConversationIds: Array.from(joinedConversationIds),
    });
    emitLifecycle({type: 'connected', socketId: target.id || '', recovered});
    rejoinTrackedConversations().catch(error => {
      socketDebug('room:rejoin:fatal', {
        message: error instanceof Error ? error.message : 'Unknown error',
      });
    });
  });

  target.on('disconnect', reason => {
    socketDebug('disconnect', {reason});
    emitLifecycle({type: 'disconnected', reason});
  });

  target.on('connect_error', error => {
    socketDebug('connect_error', {message: error.message});
    emitLifecycle({type: 'connect_error', message: error.message});
  });

  target.io.on('reconnect_attempt', attempt => {
    reconnecting = true;
    refreshSocketAuthToken().catch(error => {
      socketDebug('reconnect_attempt:token_error', {
        attempt,
        message: error instanceof Error ? error.message : 'Unknown error',
      });
    });
    socketDebug('reconnect_attempt', {attempt});
    emitLifecycle({type: 'reconnect_attempt', attempt});
  });

  target.io.on('reconnect_error', error => {
    socketDebug('reconnect_error', {message: error.message});
  });

  target.io.on('error', error => {
    socketDebug('manager_error', {message: error.message});
  });

  target.on(CHAT_SOCKET_EVENTS.messageNew, payload => {
    fanOut(CHAT_SOCKET_EVENTS.messageNew, payload);
  });
  target.on(CHAT_SOCKET_EVENTS.messageSent, payload => {
    fanOut(CHAT_SOCKET_EVENTS.messageSent, payload);
  });
  target.on(CHAT_SOCKET_EVENTS.messageStatus, payload => {
    fanOut(CHAT_SOCKET_EVENTS.messageStatus, payload);
  });
  target.on(CHAT_SOCKET_EVENTS.messageUpdate, payload => {
    fanOut(CHAT_SOCKET_EVENTS.messageUpdate, payload);
  });
  target.on(CHAT_SOCKET_EVENTS.conversationUpdate, payload => {
    fanOut(CHAT_SOCKET_EVENTS.conversationUpdate, payload);
  });
  target.on(CHAT_SOCKET_EVENTS.typing, payload => {
    fanOut(CHAT_SOCKET_EVENTS.typing, payload);
  });

  socketInitialized = true;
};

const getOrCreateSocket = async (forceRefreshToken = false) => {
  bindAppStateListener();

  if (!socket) {
    const token = await getAuthToken(forceRefreshToken);
    socket = io(SOCKET_BASE_URL, {
      ...SOCKET_OPTIONS,
      auth: {token},
    });
    bindSocketEvents(socket);
    socketDebug('socket:create', {transports: SOCKET_OPTIONS.transports});
  } else if (
    forceRefreshToken ||
    !(socket.auth && typeof socket.auth === 'object' && 'token' in socket.auth)
  ) {
    socket.auth = {token: await getAuthToken(forceRefreshToken)};
  }

  return socket;
};

const refreshSocketAuthToken = async (forceRefresh = false) => {
  const activeSocket = await getOrCreateSocket(forceRefresh);
  activeSocket.auth = {token: await getAuthToken(forceRefresh)};
};

const rejoinTrackedConversations = async () => {
  if (!socket?.connected || joinedConversationIds.size === 0) {
    return;
  }

  await Promise.all(
    Array.from(joinedConversationIds).map(async conversationId => {
      try {
        await joinConversationRoom(conversationId, {messageLimit: 50});
      } catch (error) {
        socketDebug('room:rejoin:error', {
          conversationId,
          message: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }),
  );
};

export const ensureChatSocketConnected = async (forceRefreshToken = false) => {
  const activeSocket = await getOrCreateSocket(forceRefreshToken);

  if (!activeSocket.connected) {
    emitLifecycle({type: 'connecting'});
    socketDebug('connect:attempt');
    activeSocket.connect();
  }

  return activeSocket;
};

export const subscribeToChatSocketEvent = <T extends InboundChatSocketEventName>(
  event: T,
  listener: ChatSocketSubscriber<T>,
) => {
  const subscribers = eventSubscribers.get(event) || new Set<(payload: unknown) => void>();
  subscribers.add(listener as (payload: unknown) => void);
  eventSubscribers.set(event, subscribers);
  socketDebug('listener:add', {event, listenerCount: subscribers.size});

  return () => {
    const currentSubscribers = eventSubscribers.get(event);
    if (!currentSubscribers) {
      return;
    }

    currentSubscribers.delete(listener as (payload: unknown) => void);
    socketDebug('listener:remove', {
      event,
      listenerCount: currentSubscribers.size,
    });

    if (currentSubscribers.size === 0) {
      eventSubscribers.delete(event);
    }
  };
};

export const subscribeToChatSocketLifecycle = (
  listener: (event: SocketLifecycleEvent) => void,
) => {
  lifecycleSubscribers.add(listener);
  return () => {
    lifecycleSubscribers.delete(listener);
  };
};

export const getChatSocketConnectionState = () => ({
  connected: socket?.connected ?? false,
  socketId: socket?.id ?? null,
  joinedConversationIds: Array.from(joinedConversationIds),
});

export const joinConversationRoom = async (
  conversationId: string,
  options: {messageLimit?: number} = {},
) => {
  const activeSocket = await ensureChatSocketConnected();
  joinedConversationIds.add(conversationId);
  socketDebug('room:join:emit', {conversationId, options});

  return new Promise<ChatConversationDetail>((resolve, reject) => {
    activeSocket.emit(
      CHAT_SOCKET_EVENTS.join,
      {conversationId, messageLimit: options.messageLimit},
      (response: {success: boolean; data?: ChatConversationDetail; message?: string}) => {
        if (!response?.success || !response.data) {
          socketDebug('room:join:error', {
            conversationId,
            message: response?.message || 'Failed to join conversation.',
          });
          reject(new Error(response?.message || 'Failed to join the conversation.'));
          return;
        }

        socketDebug('room:join:ack', {
          conversationId,
          unreadCount: response.data.conversation.unreadCount,
        });
        resolve(response.data);
      },
    );
  });
};

export const leaveConversationRoom = async (conversationId: string) => {
  const activeSocket = await getOrCreateSocket();
  joinedConversationIds.delete(conversationId);

  if (!activeSocket.connected) {
    return;
  }

  socketDebug('room:leave:emit', {conversationId});
  activeSocket.emit(CHAT_SOCKET_EVENTS.leave, {conversationId});
};

export const emitTypingState = async (
  conversationId: string,
  isTyping: boolean,
) => {
  const activeSocket = await ensureChatSocketConnected();
  socketDebug('typing:emit', {conversationId, isTyping});
  activeSocket.emit(CHAT_SOCKET_EVENTS.typing, {conversationId, isTyping});
};

export const emitReadState = async (
  conversationId: string,
  readAt = new Date().toISOString(),
) => {
  const activeSocket = await ensureChatSocketConnected();
  socketDebug('read:emit', {conversationId, readAt});
  activeSocket.emit(CHAT_SOCKET_EVENTS.read, {conversationId, readAt});
};

export const sendRealtimeMessage = async (payload: {
  conversationId?: string;
  participantUserId?: string;
  clientMessageId: string;
  text?: string;
  attachments?: ChatAttachment[];
  type?: 'text' | 'media' | 'image' | 'emoji' | 'shared_content';
}) => {
  const activeSocket = await ensureChatSocketConnected();
  socketDebug('message:emit', {
    conversationId: payload.conversationId,
    clientMessageId: payload.clientMessageId,
  });

  return new Promise<RealtimeMessagePayload>((resolve, reject) => {
    activeSocket.emit(
      CHAT_SOCKET_EVENTS.messageSend,
      payload,
      (response: {success: boolean; data?: RealtimeMessagePayload; message?: string}) => {
        if (!response?.success || !response.data) {
          socketDebug('message:emit:error', {
            conversationId: payload.conversationId,
            clientMessageId: payload.clientMessageId,
            message: response?.message || 'Failed to send the message.',
          });
          reject(new Error(response?.message || 'Failed to send the message.'));
          return;
        }

        socketDebug('message:emit:ack', {
          conversationId: payload.conversationId,
          clientMessageId: payload.clientMessageId,
          messageId: response.data.message.id,
        });
        resolve(response.data);
      },
    );
  });
};

export const reloadTrackedConversationState = async (conversationId: string) => {
  if (socket?.connected) {
    return joinConversationRoom(conversationId, {messageLimit: 50});
  }

  return fetchConversationDetail(conversationId);
};

export const syncUnreadConversations = () => fetchConversations();
