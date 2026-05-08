import {type BackendUser} from '../../services/backendAuth';

export type ChatMessage = {
  id: string;
  text: string;
  sentAt: string;
  sender: 'me' | 'other';
};

export type ChatThread = {
  id: string;
  userName: string;
  handle: string;
  status: string;
  unreadCount: number;
  messages: ChatMessage[];
};

const createHandle = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
    .slice(0, 12);

export const createMockChatThreads = (backendUser?: BackendUser | null): ChatThread[] => {
  const displayName = backendUser?.displayName?.trim() || 'You';
  const firstName = displayName.split(' ').filter(Boolean)[0] || 'You';
  const handleBase = backendUser?.email?.split('@')[0] || firstName;

  return [
    {
      id: 'thread-1',
      userName: 'Aarav Mehta',
      handle: '@aarav',
      status: 'Online now',
      unreadCount: 2,
      messages: [
        {
          id: 't1-m1',
          text: `Hey ${firstName}, are we still pushing the new profile build tonight?`,
          sentAt: '09:10 AM',
          sender: 'other',
        },
        {
          id: 't1-m2',
          text: 'Yes, I wrapped the auth flow and I am reviewing the final UI polish.',
          sentAt: '09:14 AM',
          sender: 'me',
        },
        {
          id: 't1-m3',
          text: 'Perfect. Send me the updated chat screen once it is ready.',
          sentAt: '09:16 AM',
          sender: 'other',
        },
      ],
    },
    {
      id: 'thread-2',
      userName: 'Neha Kapoor',
      handle: '@neha',
      status: 'Last seen 12m ago',
      unreadCount: 0,
      messages: [
        {
          id: 't2-m1',
          text: 'I really like the glass card look on the sign in screen.',
          sentAt: 'Yesterday',
          sender: 'other',
        },
        {
          id: 't2-m2',
          text: 'Same here. I am carrying that theme into the chat tab too.',
          sentAt: 'Yesterday',
          sender: 'me',
        },
      ],
    },
    {
      id: 'thread-3',
      userName: displayName,
      handle: `@${createHandle(handleBase)}`,
      status: 'Saved notes',
      unreadCount: 0,
      messages: [
        {
          id: 't3-m1',
          text: 'Remember to connect this UI to your real backend chat APIs next.',
          sentAt: 'Today',
          sender: 'other',
        },
        {
          id: 't3-m2',
          text: 'Add socket updates and persist recent messages for production.',
          sentAt: 'Today',
          sender: 'other',
        },
      ],
    },
  ];
};
