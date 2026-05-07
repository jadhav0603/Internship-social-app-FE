export type ThemeMode = 'dark' | 'light';

export type PrivacySettings = {
  privateAccount: boolean;
  showActivityStatus: boolean;
  allowMentions: boolean;
  personalizedAds: boolean;
};

export type BlockedAccount = {
  id: string;
  username: string;
  blockedAt: string;
};

export type TimeManagementSettings = {
  dailyLimitMinutes: number;
  reminderEveryMinutes: number;
  lockAtLimit: boolean;
  bedtimeMode: boolean;
  bedtimeStart: string;
  bedtimeEnd: string;
};

export type SettingsState = {
  displayName: string;
  email: string;
  bio: string;
  themeMode: ThemeMode;
  privacy: PrivacySettings;
  blockedAccounts: BlockedAccount[];
  timeManagement: TimeManagementSettings;
};

let settingsState: SettingsState = {
  displayName: 'Akash',
  email: 'akash@example.com',
  bio: 'Building SocialApp one feature at a time.',
  themeMode: 'dark',
  privacy: {
    privateAccount: false,
    showActivityStatus: true,
    allowMentions: true,
    personalizedAds: false,
  },
  blockedAccounts: [],
  timeManagement: {
    dailyLimitMinutes: 120,
    reminderEveryMinutes: 30,
    lockAtLimit: false,
    bedtimeMode: false,
    bedtimeStart: '23:00',
    bedtimeEnd: '07:00',
  },
};

const delay = (ms = 180) => new Promise<void>(resolve => setTimeout(resolve, ms));

const cloneState = (): SettingsState => ({
  ...settingsState,
  privacy: {...settingsState.privacy},
  blockedAccounts: settingsState.blockedAccounts.map(account => ({...account})),
  timeManagement: {...settingsState.timeManagement},
});

export const loadSettings = async (): Promise<SettingsState> => {
  await delay();
  return cloneState();
};

export const saveProfile = async (profile: Pick<SettingsState, 'displayName' | 'email' | 'bio'>): Promise<void> => {
  await delay();
  settingsState = {
    ...settingsState,
    displayName: profile.displayName.trim(),
    email: profile.email.trim(),
    bio: profile.bio.trim(),
  };
};

export const changePassword = async (
  currentPassword: string,
  nextPassword: string,
  confirmPassword: string,
): Promise<void> => {
  await delay();

  if (!currentPassword || !nextPassword || !confirmPassword) {
    throw new Error('Please fill all password fields.');
  }

  if (nextPassword.length < 8) {
    throw new Error('New password must be at least 8 characters.');
  }

  if (nextPassword !== confirmPassword) {
    throw new Error('New password and confirm password do not match.');
  }
};

export const savePrivacySettings = async (privacy: PrivacySettings): Promise<void> => {
  await delay();
  settingsState = {
    ...settingsState,
    privacy: {...privacy},
  };
};

export const saveThemeMode = async (themeMode: ThemeMode): Promise<void> => {
  await delay(120);
  settingsState = {
    ...settingsState,
    themeMode,
  };
};

export const loadBlockedAccounts = async (): Promise<BlockedAccount[]> => {
  await delay(120);
  return settingsState.blockedAccounts.map(account => ({...account}));
};

export const blockAccount = async (username: string): Promise<void> => {
  await delay(120);
  const cleaned = username.trim().replace(/^@+/, '');

  if (!cleaned) {
    throw new Error('Enter a username to block.');
  }

  const exists = settingsState.blockedAccounts.some(
    account => account.username.toLowerCase() === cleaned.toLowerCase(),
  );

  if (exists) {
    throw new Error('This account is already blocked.');
  }

  settingsState = {
    ...settingsState,
    blockedAccounts: [
      {
        id: `blocked-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        username: cleaned,
        blockedAt: new Date().toISOString(),
      },
      ...settingsState.blockedAccounts,
    ],
  };
};

export const unblockAccount = async (accountId: string): Promise<void> => {
  await delay(120);
  settingsState = {
    ...settingsState,
    blockedAccounts: settingsState.blockedAccounts.filter(account => account.id !== accountId),
  };
};

export const loadTimeManagementSettings = async (): Promise<TimeManagementSettings> => {
  await delay(120);
  return {...settingsState.timeManagement};
};

export const saveTimeManagementSettings = async (timeManagement: TimeManagementSettings): Promise<void> => {
  await delay(120);

  if (!Number.isFinite(timeManagement.dailyLimitMinutes) || timeManagement.dailyLimitMinutes <= 0) {
    throw new Error('Daily limit must be greater than zero.');
  }

  if (!Number.isFinite(timeManagement.reminderEveryMinutes) || timeManagement.reminderEveryMinutes <= 0) {
    throw new Error('Reminder interval must be greater than zero.');
  }

  settingsState = {
    ...settingsState,
    timeManagement: {
      ...timeManagement,
      dailyLimitMinutes: Math.round(timeManagement.dailyLimitMinutes),
      reminderEveryMinutes: Math.round(timeManagement.reminderEveryMinutes),
    },
  };
};
