export type SettingsRouteName =
  | 'EditProfile'
  | 'ChangePassword'
  | 'PrivacySettings'
  | 'SavedPosts'
  | 'Favourites'
  | 'BlockedAccounts'
  | 'TimeManagement'
  | 'About';

export type SettingsOptionType = 'link' | 'toggle';

export type SettingsOptionConfig = {
  id: string;
  title: string;
  subtitle: string;
  type: SettingsOptionType;
  routeName?: SettingsRouteName;
  iconKey:
    | 'user'
    | 'lock'
    | 'theme'
    | 'shield'
    | 'bookmark'
    | 'clock'
    | 'blocked'
    | 'info'
    | 'favourite';
};

export type SettingsSectionConfig = {
  id: string;
  title: string;
  options: SettingsOptionConfig[];
};

export const SETTINGS_SECTIONS: SettingsSectionConfig[] = [
  {
    id: 'account',
    title: 'Account',
    options: [
      {
        id: 'edit-profile',
        title: 'Edit Profile',
        subtitle: 'Update your name and bio',
        type: 'link',
        routeName: 'EditProfile',
        iconKey: 'user',
      },
      {
        id: 'change-password',
        title: 'Change Password',
        subtitle: 'Keep your account secure',
        type: 'link',
        routeName: 'ChangePassword',
        iconKey: 'lock',
      },
      {
        id: 'saved-posts',
        title: 'Saved',
        subtitle: 'See posts you bookmarked',
        type: 'link',
        routeName: 'SavedPosts',
        iconKey: 'bookmark',
      },
      {
        id: 'favourites',
        title: 'Favourites',
        subtitle: 'Save your favorite accounts for quick access',
        type: 'link',
        routeName: 'Favourites',
        iconKey: 'favourite',
      },
    ],
  },
  {
    id: 'preferences',
    title: 'Preferences',
    options: [
      {
        id: 'theme-mode',
        title: 'Dark Mode',
        subtitle: 'Turn off to switch to light mode',
        type: 'toggle',
        iconKey: 'theme',
      },
      {
        id: 'time-management',
        title: 'Time Management',
        subtitle: 'Set your daily app usage limits and reminders',
        type: 'link',
        routeName: 'TimeManagement',
        iconKey: 'clock',
      },
    ],
  },
  {
    id: 'privacy',
    title: 'Privacy',
    options: [
      {
        id: 'privacy-settings',
        title: 'Privacy Settings',
        subtitle: 'Control visibility and activity preferences',
        type: 'link',
        routeName: 'PrivacySettings',
        iconKey: 'shield',
      },
      {
        id: 'blocked-accounts',
        title: 'Blocked',
        subtitle: 'Manage accounts you have blocked',
        type: 'link',
        routeName: 'BlockedAccounts',
        iconKey: 'blocked',
      },
    ],
  },
  {
    id: 'about',
    title: 'About',
    options: [
      {
        id: 'about-app',
        title: 'About Your Profile',
        subtitle: 'See your profile name, photo, and date joined',
        type: 'link',
        routeName: 'About',
        iconKey: 'info',
      },
    ],
  },
];
