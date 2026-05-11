export const CHAT_SOCKET_EVENTS = {
  join: 'chat:join',
  leave: 'chat:leave',
  typing: 'chat:typing',
  read: 'chat:read',
  messageSend: 'chat:message:send',
  messageNew: 'chat:message:new',
  messageSent: 'chat:message:sent',
  messageStatus: 'chat:message:status',
  messageUpdate: 'chat:message:update',
  conversationUpdate: 'chat:conversation:update',
  healthCheck: 'chat:health:check',
} as const;

export type ChatSocketEventName =
  (typeof CHAT_SOCKET_EVENTS)[keyof typeof CHAT_SOCKET_EVENTS];
