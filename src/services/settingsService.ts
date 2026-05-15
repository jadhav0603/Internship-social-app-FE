import auth from '@react-native-firebase/auth';
import {NativeModules} from 'react-native';
import {API_BASE_URL} from '../config/api';
import {fetchApiWithFallback} from '../api/apiClient';

export type ThemeMode = 'dark' | 'light';

export type PrivacySettings = {
  privateAccount: boolean;
  showActivityStatus: boolean;
  allowMentions: boolean;
  personalizedAds: boolean;
};

export type BlockedAccount = {
  id: string;
  accountId?: string;
  firebaseUid?: string;
  username: string;
  displayName?: string;
  email?: string;
  blockedAt: string;
};

export type FavouriteAccount = {
  id: string;
  accountId?: string;
  firebaseUid?: string;
  username: string;
  displayName?: string;
  email?: string;
  favouritedAt: string;
};

export type BlockAccountSuggestion = {
  id: string;
  username: string;
  displayName: string;
  email: string;
  photoURL: string;
  isFriend: boolean;
};

export type FavouriteAccountSuggestion = BlockAccountSuggestion;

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

export type AboutProfile = {
  displayName: string;
  photoURL: string;
  accountCreatedAt: string | null;
};

type BackendResponse<TData> = {
  success: boolean;
  message?: string;
  data?: TData;
};

type BackendSettingsData = {
  user?: {
    id?: string;
    firebaseUid?: string;
    displayName?: string;
    email?: string;
    photoURL?: string;
    bio?: string;
    createdAt?: string;
    updatedAt?: string;
  };
  settings?: {
    profile?: {
      bio?: string;
    };
    privacy?: {
      accountVisibility?: 'public' | 'private';
      showActivityStatus?: boolean;
      allowMentionsFrom?: 'everyone' | 'followers' | 'no_one';
      personalizedAds?: boolean;
    };
    preferences?: {
      darkMode?: boolean;
    };
    blockedAccounts?: BackendBlockedAccount[];
    favouriteAccounts?: BackendFavouriteAccount[];
    timeManagement?: TimeManagementSettings;
    createdAt?: string;
    updatedAt?: string;
  };
};

type BackendBlockedAccount = {
  id?: string;
  accountId?: string;
  firebaseUid?: string;
  username?: string;
  displayName?: string;
  email?: string;
  blockedAt?: string;
};

type BackendFavouriteAccount = {
  id?: string;
  accountId?: string;
  firebaseUid?: string;
  username?: string;
  displayName?: string;
  email?: string;
  favouritedAt?: string;
};

type BackendBlockAccountSuggestion = {
  id?: string;
  username?: string;
  displayName?: string;
  email?: string;
  photoURL?: string;
  isFriend?: boolean;
};

type BackendSearchSuggestionUser = {
  id?: string;
  _id?: string;
  username?: string;
  displayName?: string;
  email?: string;
  photoURL?: string;
  bio?: string;
};

type BackendSearchSuggestionsPayload = {
  data?: {
    users?: BackendSearchSuggestionUser[];
  };
  users?: BackendSearchSuggestionUser[];
};

type TimeManagementData = {
  timeManagement?: TimeManagementSettings;
  settings?: {
    timeManagement?: TimeManagementSettings;
  };
};

let cachedWorkingApiBaseUrl: string | null = null;

const DEFAULT_PRIVACY: PrivacySettings = {
  privateAccount: false,
  showActivityStatus: true,
  allowMentions: true,
  personalizedAds: false,
};

const DEFAULT_TIME_MANAGEMENT: TimeManagementSettings = {
  dailyLimitMinutes: 120,
  reminderEveryMinutes: 30,
  lockAtLimit: false,
  bedtimeMode: false,
  bedtimeStart: '23:00',
  bedtimeEnd: '07:00',
};

const getAuthToken = async (): Promise<string> => {
  const token = await auth().currentUser?.getIdToken();
  if (!token) {
    throw new Error('User is not authenticated.');
  }
  return token;
};

const toUniqueList = (values: string[]): string[] => Array.from(new Set(values.filter(Boolean)));

const parseHostFromUrl = (url: string): string | null => {
  const match = url.match(/^[a-zA-Z]+:\/\/([^/:?#]+)/);
  if (!match?.[1]) {
    return null;
  }

  return match[1];
};

const getMetroHostApiBaseUrl = (): string => {
  const sourceCodeModule = (NativeModules as {
    SourceCode?: {
      scriptURL?: string;
      getConstants?: () => {scriptURL?: string};
    };
  }).SourceCode;

  if (!sourceCodeModule) {
    return '';
  }

  const scriptUrl =
    sourceCodeModule.scriptURL ||
    (typeof sourceCodeModule.getConstants === 'function'
      ? sourceCodeModule.getConstants()?.scriptURL
      : '');

  if (!scriptUrl) {
    return '';
  }

  const host = parseHostFromUrl(scriptUrl);
  if (!host || host === 'localhost' || host === '127.0.0.1') {
    return '';
  }

  return `http://${host}:5000/api`;
};

const buildApiBaseUrlCandidates = (): string[] => {
  const configured = API_BASE_URL.replace(/\/+$/, '');
  const metroHost = getMetroHostApiBaseUrl();
  const candidates = toUniqueList([
    cachedWorkingApiBaseUrl || '',
    metroHost,
    configured,
    'http://10.0.2.2:5000/api',
    'http://127.0.0.1:5000/api',
    'http://localhost:5000/api',
  ]);

  return candidates;
};

const callSettingsApi = async <TData = undefined, TBody extends Record<string, unknown> | undefined = undefined>(
  path: string,
  method: 'GET' | 'PUT' | 'POST' | 'DELETE',
  body?: TBody,
): Promise<BackendResponse<TData>> => {
  const token = await getAuthToken();
  const baseUrlCandidates = buildApiBaseUrlCandidates();
  let successfulResponse: BackendResponse<TData> | null = null;
  let lastResponseError: Error | null = null;
  let lastNetworkError: unknown = null;

  for (const baseUrl of baseUrlCandidates) {
    let response: Response | null = null;
    try {
      response = await fetchApiWithFallback(path, {
        baseUrls: [baseUrl],
        method,
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: body ? JSON.stringify(body) : undefined,
      });
    } catch (networkError: unknown) {
      lastNetworkError = networkError;
      if (__DEV__) {
        const detail = networkError instanceof Error ? networkError.message : String(networkError);
        console.warn(`[Settings API] network error for ${method} ${baseUrl}${path}: ${detail}`);
      }
      continue;
    }

    const raw = await response.text();
    let payload: BackendResponse<TData> | null = null;

    try {
      payload = JSON.parse(raw) as BackendResponse<TData>;
    } catch {
      const snippet = raw.trim().slice(0, 80);
      if (__DEV__) {
        console.warn(
          `[Settings API] non-JSON response for ${method} ${baseUrl}${path} (${response.status}):`,
          snippet || '<empty>',
        );
      }
      continue;
    }

    if (response.ok && payload.success) {
      cachedWorkingApiBaseUrl = baseUrl;
      successfulResponse = payload;
      break;
    }

    const responseError = new Error(payload.message || `Settings request failed (${response.status}).`);
    const isRouteNotFound =
      response.status === 404 ||
      /route not found/i.test(responseError.message);

    if (isRouteNotFound) {
      continue;
    }

    lastResponseError = responseError;
    break;
  }

  if (successfulResponse) {
    return successfulResponse;
  }

  if (lastResponseError) {
    throw lastResponseError;
  }

  const detail = lastNetworkError instanceof Error ? lastNetworkError.message : 'Network request failed.';
  if (__DEV__) {
    console.warn(
      `[Settings API] could not reach settings service. Tried: ${baseUrlCandidates.join(', ')}. ${detail}`,
    );
  }
  throw new Error('Could not reach settings service. Please check backend connection.');
};

const expectData = <TData>(payload: BackendResponse<TData>, fallbackMessage: string): TData => {
  if (payload.data === undefined) {
    throw new Error(payload.message || fallbackMessage);
  }
  return payload.data;
};

const callFavouritesApi = async <
  TData = undefined,
  TBody extends Record<string, unknown> | undefined = undefined,
>(
  pathSuffix: string,
  method: 'GET' | 'PUT' | 'POST' | 'DELETE',
  body?: TBody,
): Promise<BackendResponse<TData>> => {
  const isRouteNotFoundError = (error: unknown): boolean =>
    error instanceof Error && /route not found/i.test(error.message);

  try {
    return await callSettingsApi<TData, TBody>(`/settings/favourites${pathSuffix}`, method, body);
  } catch (favouritesError: unknown) {
    if (isRouteNotFoundError(favouritesError)) {
      cachedWorkingApiBaseUrl = null;
      try {
        return await callSettingsApi<TData, TBody>(`/settings/favourites${pathSuffix}`, method, body);
      } catch {
        // Continue to US spelling fallback.
      }
    }

    try {
      return await callSettingsApi<TData, TBody>(`/settings/favorites${pathSuffix}`, method, body);
    } catch (favoritesError: unknown) {
      if (isRouteNotFoundError(favoritesError)) {
        cachedWorkingApiBaseUrl = null;
        return callSettingsApi<TData, TBody>(`/settings/favorites${pathSuffix}`, method, body);
      }

      throw favoritesError;
    }
  }
};

const mapBlockedAccounts = (
  blockedAccounts?: BackendBlockedAccount[],
): BlockedAccount[] => {
  if (!Array.isArray(blockedAccounts)) {
    return [];
  }

  return blockedAccounts
    .filter(account => account?.id && account?.username)
    .map(account => ({
      id: account.id as string,
      accountId: account.accountId,
      firebaseUid: account.firebaseUid,
      username: account.username as string,
      displayName: account.displayName || account.username,
      email: account.email || '',
      blockedAt: account.blockedAt || new Date().toISOString(),
    }));
};

const mapFavouriteAccounts = (
  favouriteAccounts?: BackendFavouriteAccount[],
): FavouriteAccount[] => {
  if (!Array.isArray(favouriteAccounts)) {
    return [];
  }

  return favouriteAccounts
    .filter(account => account?.id && account?.username)
    .map(account => ({
      id: account.id as string,
      accountId: account.accountId,
      firebaseUid: account.firebaseUid,
      username: account.username as string,
      displayName: account.displayName || account.username,
      email: account.email || '',
      favouritedAt: account.favouritedAt || new Date().toISOString(),
    }));
};

const mapBlockSuggestions = (
  suggestions?: BackendBlockAccountSuggestion[],
): BlockAccountSuggestion[] => {
  if (!Array.isArray(suggestions)) {
    return [];
  }

  return suggestions
    .filter(item => item?.id && (item?.displayName || item?.username || item?.email))
    .map(item => ({
      id: item.id as string,
      username: (item.username || item.displayName || item.email || 'user') as string,
      displayName: (item.displayName || item.username || item.email || 'User') as string,
      email: (item.email || '') as string,
      photoURL: (item.photoURL || '') as string,
      isFriend: Boolean(item.isFriend),
    }));
};

const mapSearchFallbackSuggestions = (
  users?: BackendSearchSuggestionUser[],
  limit: number = 12,
): BlockAccountSuggestion[] => {
  if (!Array.isArray(users)) {
    return [];
  }

  return users
    .map(user => {
      const id = (user.id || user._id || '').trim();
      const displayName = (user.displayName || '').trim();
      const email = (user.email || '').trim();
      const rawUsername = (user.username || displayName || email.split('@')[0] || 'user').trim();
      const username = rawUsername.replace(/^@+/, '') || 'user';

      if (!id || (!displayName && !username && !email)) {
        return null;
      }

      return {
        id,
        username,
        displayName: displayName || username || email || 'User',
        email,
        photoURL: (user.photoURL || '').trim(),
        isFriend: false,
      } as BlockAccountSuggestion;
    })
    .filter((entry): entry is BlockAccountSuggestion => Boolean(entry))
    .slice(0, limit);
};

const loadSuggestionFallbackFromSearch = async (
  query: string,
  limit: number,
): Promise<BlockAccountSuggestion[]> => {
  const q = query.trim();
  if (!q) {
    return [];
  }

  try {
    const params = new URLSearchParams({
      q,
      page: '1',
      limit: String(limit),
      persistRecent: 'false',
    });
    const payload = await callSettingsApi<BackendSearchSuggestionsPayload>(
      `/search?${params.toString()}`,
      'GET',
    );
    const users = Array.isArray(payload.data?.users)
      ? payload.data?.users
      : Array.isArray(payload.users)
        ? payload.users
        : [];
    return mapSearchFallbackSuggestions(users, limit);
  } catch {
    return [];
  }
};

const normalizeTimeManagement = (timeManagement?: TimeManagementSettings): TimeManagementSettings => {
  if (!timeManagement) {
    return {...DEFAULT_TIME_MANAGEMENT};
  }

  return {
    dailyLimitMinutes:
      Number.isFinite(timeManagement.dailyLimitMinutes) && timeManagement.dailyLimitMinutes > 0
        ? Math.round(timeManagement.dailyLimitMinutes)
        : DEFAULT_TIME_MANAGEMENT.dailyLimitMinutes,
    reminderEveryMinutes:
      Number.isFinite(timeManagement.reminderEveryMinutes) && timeManagement.reminderEveryMinutes > 0
        ? Math.round(timeManagement.reminderEveryMinutes)
        : DEFAULT_TIME_MANAGEMENT.reminderEveryMinutes,
    lockAtLimit: Boolean(timeManagement.lockAtLimit),
    bedtimeMode: Boolean(timeManagement.bedtimeMode),
    bedtimeStart: timeManagement.bedtimeStart || DEFAULT_TIME_MANAGEMENT.bedtimeStart,
    bedtimeEnd: timeManagement.bedtimeEnd || DEFAULT_TIME_MANAGEMENT.bedtimeEnd,
  };
};

const mapSettingsState = (data: BackendSettingsData): SettingsState => {
  const backendPrivacy = data.settings?.privacy;
  const backendDarkMode = data.settings?.preferences?.darkMode;

  return {
    displayName: data.user?.displayName || '',
    email: data.user?.email || '',
    bio: data.settings?.profile?.bio || data.user?.bio || '',
    // Default to dark when backend preference has not been initialized yet.
    themeMode: backendDarkMode === undefined ? 'dark' : backendDarkMode ? 'dark' : 'light',
    privacy: {
      privateAccount: backendPrivacy?.accountVisibility === 'private',
      showActivityStatus: backendPrivacy?.showActivityStatus ?? DEFAULT_PRIVACY.showActivityStatus,
      allowMentions: (backendPrivacy?.allowMentionsFrom || 'everyone') !== 'no_one',
      personalizedAds: backendPrivacy?.personalizedAds ?? DEFAULT_PRIVACY.personalizedAds,
    },
    blockedAccounts: mapBlockedAccounts(data.settings?.blockedAccounts),
    timeManagement: normalizeTimeManagement(data.settings?.timeManagement),
  };
};

const mapAboutProfile = (data: BackendSettingsData): AboutProfile => {
  const fallbackName = data.user?.email?.split('@')[0] || 'User';
  const displayName = (data.user?.displayName || fallbackName).trim() || 'User';
  const photoURL = (data.user?.photoURL || '').trim();

  return {
    displayName,
    photoURL,
    accountCreatedAt: data.user?.createdAt || data.settings?.createdAt || null,
  };
};

export const loadSettings = async (): Promise<SettingsState> => {
  const payload = await callSettingsApi<BackendSettingsData>('/settings/me', 'GET');
  const data = expectData(payload, 'Could not load settings.');
  return mapSettingsState(data);
};

export const loadAboutProfile = async (): Promise<AboutProfile> => {
  const payload = await callSettingsApi<BackendSettingsData>('/settings/me', 'GET');
  const data = expectData(payload, 'Could not load profile information.');
  return mapAboutProfile(data);
};

export const saveProfile = async (profile: Pick<SettingsState, 'displayName' | 'bio'>): Promise<void> => {
  const displayName = profile.displayName.trim();
  const bio = profile.bio.trim();

  if (!displayName) {
    throw new Error('Display name is required.');
  }

  await callSettingsApi('/settings/profile', 'PUT', {
    displayName,
    bio,
  });

  // Keep Firebase Auth profile aligned so any local fallback never shows stale name.
  try {
    await auth().currentUser?.updateProfile({displayName});
  } catch {
    // Backend is source of truth; Firebase profile sync here is best effort.
  }

  // Keep backend auth-sync projection aligned with latest name immediately.
  await callSettingsApi('/auth/sync', 'POST', {
    displayName,
  });
};

const validateNewPasswordPayload = (nextPassword: string, confirmPassword: string): void => {
  if (!nextPassword || !confirmPassword) {
    throw new Error('Please fill all password fields.');
  }

  if (nextPassword.length < 8) {
    throw new Error('New password must be at least 8 characters.');
  }

  if (nextPassword !== confirmPassword) {
    throw new Error('New password and confirm password do not match.');
  }
};

export const changePassword = async (
  currentPassword: string,
  nextPassword: string,
  confirmPassword: string,
): Promise<void> => {
  if (!currentPassword) {
    throw new Error('Please fill all password fields.');
  }

  validateNewPasswordPayload(nextPassword, confirmPassword);

  await callSettingsApi('/settings/password', 'PUT', {
    currentPassword,
    newPassword: nextPassword,
    confirmPassword,
    mode: 'change',
  });
};

export const createPasswordForGoogle = async (
  nextPassword: string,
  confirmPassword: string,
): Promise<void> => {
  validateNewPasswordPayload(nextPassword, confirmPassword);

  await callSettingsApi('/settings/password', 'PUT', {
    newPassword: nextPassword,
    confirmPassword,
    mode: 'create',
  });
};

export const savePrivacySettings = async (privacy: PrivacySettings): Promise<void> => {
  await callSettingsApi('/settings/privacy', 'PUT', {
    accountVisibility: privacy.privateAccount ? 'private' : 'public',
    showActivityStatus: privacy.showActivityStatus,
    allowMentionsFrom: privacy.allowMentions ? 'everyone' : 'no_one',
    personalizedAds: privacy.personalizedAds,
  });
};

export const saveThemeMode = async (themeMode: ThemeMode): Promise<void> => {
  await callSettingsApi('/settings/preferences', 'PUT', {
    darkMode: themeMode === 'dark',
  });
};

export const loadBlockedAccounts = async (): Promise<BlockedAccount[]> => {
  const payload = await callSettingsApi<BlockedAccount[]>('/settings/blocked', 'GET');
  const data = expectData(payload, 'Could not load blocked accounts.');

  if (!Array.isArray(data)) {
    throw new Error('Could not load blocked accounts.');
  }

  return data
    .filter(account => account?.id && account?.username)
    .map(account => ({
      id: account.id,
      accountId: account.accountId,
      firebaseUid: account.firebaseUid,
      username: account.username,
      displayName: account.displayName || account.username,
      email: account.email || '',
      blockedAt: account.blockedAt || new Date().toISOString(),
    }));
};

export const loadBlockAccountSuggestions = async (
  query: string,
  limit: number = 12,
): Promise<BlockAccountSuggestion[]> => {
  const safeLimit = Number.isFinite(limit) ? Math.min(Math.max(Math.floor(limit), 1), 25) : 12;
  const q = query.trim();
  const params = new URLSearchParams({
    q,
    limit: String(safeLimit),
  });

  try {
    const payload = await callSettingsApi<BackendBlockAccountSuggestion[]>(
      `/settings/blocked/suggestions?${params.toString()}`,
      'GET',
    );
    const data = expectData(payload, 'Could not load account suggestions.');
    const mapped = mapBlockSuggestions(data);
    if (mapped.length > 0 || !q) {
      return mapped;
    }
  } catch {
    // Fall through to global-search fallback below.
  }

  return loadSuggestionFallbackFromSearch(q, safeLimit);
};

export const blockAccount = async (username: string): Promise<void> => {
  const cleaned = username.trim().replace(/^@+/, '');

  if (!cleaned) {
    throw new Error('Enter an account name to block.');
  }

  if (cleaned.length > 80) {
    throw new Error('Name must be at most 80 characters.');
  }

  await callSettingsApi('/settings/blocked', 'POST', {
    name: cleaned,
  });
};

export const blockAccountById = async (accountId: string): Promise<void> => {
  const cleanedId = accountId.trim();
  if (!cleanedId) {
    throw new Error('Account id is required.');
  }

  await callSettingsApi('/settings/blocked', 'POST', {
    accountId: cleanedId,
  });
};

export const unblockAccount = async (accountId: string): Promise<void> => {
  if (!accountId.trim()) {
    throw new Error('Blocked account id is required.');
  }

  await callSettingsApi(`/settings/blocked/${encodeURIComponent(accountId)}`, 'DELETE');
};

export const loadFavouriteAccounts = async (): Promise<FavouriteAccount[]> => {
  const payload = await callFavouritesApi<BackendFavouriteAccount[]>('', 'GET');
  const data = expectData(payload, 'Could not load favourite accounts.');
  return mapFavouriteAccounts(data);
};

export const loadFavouriteAccountSuggestions = async (
  query: string,
  limit: number = 12,
): Promise<FavouriteAccountSuggestion[]> => {
  const safeLimit = Number.isFinite(limit) ? Math.min(Math.max(Math.floor(limit), 1), 25) : 12;
  const q = query.trim();
  const params = new URLSearchParams({
    q,
    limit: String(safeLimit),
  });

  try {
    const payload = await callFavouritesApi<BackendBlockAccountSuggestion[]>(
      `/suggestions?${params.toString()}`,
      'GET',
    );
    const data = expectData(payload, 'Could not load account suggestions.');
    const mapped = mapBlockSuggestions(data);
    if (mapped.length > 0 || !q) {
      return mapped;
    }
  } catch {
    // Fall back to blocked-search pipeline below.
  }

  return loadBlockAccountSuggestions(q, safeLimit);
};

export const favouriteAccount = async (username: string): Promise<void> => {
  const cleaned = username.trim().replace(/^@+/, '');

  if (!cleaned) {
    throw new Error('Enter an account name to add.');
  }

  if (cleaned.length > 80) {
    throw new Error('Name must be at most 80 characters.');
  }

  await callFavouritesApi('', 'POST', {
    name: cleaned,
  });
};

export const favouriteAccountById = async (accountId: string): Promise<void> => {
  const cleanedId = accountId.trim();
  if (!cleanedId) {
    throw new Error('Account id is required.');
  }

  await callFavouritesApi('', 'POST', {
    accountId: cleanedId,
  });
};

export const unfavouriteAccount = async (accountId: string): Promise<void> => {
  if (!accountId.trim()) {
    throw new Error('Favourite account id is required.');
  }

  await callFavouritesApi(`/${encodeURIComponent(accountId)}`, 'DELETE');
};

export const loadTimeManagementSettings = async (): Promise<TimeManagementSettings> => {
  const payload = await callSettingsApi<TimeManagementData>('/settings/time-management', 'GET');
  const data = expectData(payload, 'Could not load time management settings.');

  if (data.timeManagement) {
    return normalizeTimeManagement(data.timeManagement);
  }

  return normalizeTimeManagement(data.settings?.timeManagement);
};

export const saveTimeManagementSettings = async (timeManagement: TimeManagementSettings): Promise<void> => {
  if (!Number.isFinite(timeManagement.dailyLimitMinutes) || timeManagement.dailyLimitMinutes <= 0) {
    throw new Error('Daily limit must be greater than zero.');
  }

  if (!Number.isFinite(timeManagement.reminderEveryMinutes) || timeManagement.reminderEveryMinutes <= 0) {
    throw new Error('Reminder interval must be greater than zero.');
  }

  await callSettingsApi('/settings/time-management', 'PUT', timeManagement);
};
