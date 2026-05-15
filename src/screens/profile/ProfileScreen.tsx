import auth, {type FirebaseAuthTypes} from '@react-native-firebase/auth';
import {useFocusEffect, useNavigation, useRoute, type RouteProp} from '@react-navigation/native';
import {type NativeStackNavigationProp} from '@react-navigation/native-stack';
import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {
  ActivityIndicator,
  Modal,
  PermissionsAndroid,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Svg, {Circle, Path, Rect} from 'react-native-svg';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {BlurView} from '@react-native-community/blur';
import {postsApi} from '../../api/postsApi';
import {ShareContentModal} from '../../components/common/ShareContentModal';
import {showToast} from '../../components/common/ThemedToast';
import {ProfileHero} from '../../components/profile/ProfileHero';
import {
  BackIcon,
  ImageOutlineIcon,
  PaletteSwatchIcon,
  SettingsIcon,
  ShareIcon,
} from '../../components/profile/ProfileIcons';
import {ProfileMessageBanner} from '../../components/profile/ProfileMessageBanner';
import {ProfilePostGrid} from '../../components/profile/ProfilePostGrid';
import {ProfileScreenSkeleton} from '../../components/profile/ProfileScreenSkeleton';
import {type ProfileTabKey, ProfileTabs} from '../../components/profile/ProfileTabs';
import {CoverThemePickerModal} from '../../components/profile/CoverThemePickerModal';
import {HEADER, NAV} from '../../global/constants';
import {type RootStackParamList} from '../../navigation/RootNavigator';
import {type BackendUser} from '../../services/backendAuth';
import {
  cancelOutgoingFriendRequest,
  fetchMutualFriends,
  type MutualFriendUser,
  resolveFriendshipState,
  respondToFriendRequest,
  sendFriendRequest,
  unfriendUser,
  type FriendshipState,
} from '../../services/friends';
import {launchCamera, launchImageLibrary} from '../../services/mediaPicker';
import {
  cleanupCroppedImage,
  type CropTarget,
} from '../../services/imageCropper';
import {
  createImageCropRequest,
} from '../../services/imageCropRequests';
import {
  getCachedProfile,
  getMyProfile,
  getUserProfile,
  setCachedProfile,
  updateMyProfile,
  uploadCoverPhoto,
  uploadProfilePhoto,
} from '../../services/profile';
import {
  type BlockedAccount,
  loadBlockedAccounts,
  unblockAccount,
} from '../../services/settingsService';
import {Colors, spacing} from '../../theme';
import {type CoverThemePreset, resolveCoverThemePreset} from '../../theme/coverThemes';
import {useTheme} from '../../context/ThemeContext';
import {type Post} from '../../types';
import {profileScreenStyles as styles} from './ProfileScreen.style';
import {UnfriendModal} from './UnfriendModal';
import {SuggestedUsersRow} from '../../components/feed/SuggestedUsersRow';
import {useNotificationStore} from '../../store/notificationStore';
import {useFeedStore} from '../../store/feedStore';
import {type SharedContentPayload} from '../../services/chatmessaging/chatApi';

type ProfileScreenProps = {
  onSignOut: () => Promise<void>;
};

type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'Profile'>;
type ProfileRouteProp =
  | RouteProp<RootStackParamList, 'Profile'>
  | RouteProp<RootStackParamList, 'UserProfile'>;

const DEFAULT_PROFILE_BIO = "Hey there, I'm using SocialApp";
const PROFILE_POSTS_CACHE_TTL_MS = 60_000;
const PROFILE_POSTS_INITIAL_LIMIT = 30;

const profilePostsCache = new Map<string, {expiresAt: number; posts: Post[]}>();

const getProfilePostsCacheKey = (identifier: string) => identifier || 'me';

const getCachedProfilePosts = (identifier: string) => {
  const key = getProfilePostsCacheKey(identifier);
  const cached = profilePostsCache.get(key);

  if (!cached || cached.expiresAt <= Date.now()) {
    profilePostsCache.delete(key);
    return [];
  }

  return cached.posts;
};

const setCachedProfilePosts = (identifier: string, posts: Post[]) => {
  profilePostsCache.set(getProfilePostsCacheKey(identifier), {
    expiresAt: Date.now() + PROFILE_POSTS_CACHE_TTL_MS,
    posts,
  });
};

const normalizePosts = (posts?: Post[] | null): Post[] =>
  Array.isArray(posts) ? posts : [];

const normalizeProfilePosts = (
  posts?: BackendUser['profilePosts'] | null,
): NonNullable<BackendUser['profilePosts']> =>
  Array.isArray(posts) ? posts : [];

const createFallbackProfile = ({
  displayName,
  email,
  firebaseUid,
  photoURL,
  userId,
}: {
  displayName?: string;
  email?: string | null;
  firebaseUid?: string;
  photoURL?: string | null;
  userId?: string;
}): BackendUser => {
  const now = new Date().toISOString();
  const resolvedDisplayName =
    displayName?.trim() || email?.split('@')[0] || 'Profile';

  return {
    id: userId || firebaseUid || 'profile',
    firebaseUid: firebaseUid || '',
    email: email || '',
    displayName: resolvedDisplayName,
    photoURL: photoURL || '',
    googlePhotoURL: photoURL || '',
    fcmToken: '',
    provider: '',
    emailVerified: false,
    lastLoginAt: now,
    bio: '',
    profileStats: {
      posts: 0,
      friends: 0,
    },
    profileHighlights: [],
    profilePosts: [],
    createdAt: now,
    updatedAt: now,
  };
};

const requestCameraPermission = async () => {
  if (Platform.OS !== 'android') {
    return true;
  }

  const alreadyGranted = await PermissionsAndroid.check(
    PermissionsAndroid.PERMISSIONS.CAMERA,
  );

  if (alreadyGranted) {
    return true;
  }

  const result = await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.CAMERA,
  );

  return result === PermissionsAndroid.RESULTS.GRANTED;
};

const inferStateFromError = (
  errorMessage: string,
  currentState: FriendshipState,
): FriendshipState => {
  const normalized = errorMessage.toLowerCase();

  if (normalized.includes('already friends')) {
    return {state: 'friends'};
  }

  if (normalized.includes('already pending')) {
    if (currentState.state === 'outgoing_pending') {
      return currentState;
    }

    return {state: 'outgoing_pending', requestId: ''};
  }

  if (normalized.includes('auto-accepted')) {
    return {state: 'friends'};
  }

  return currentState;
};

const normalizeComparableValue = (value?: string | null) =>
  String(value ?? '').trim().toLowerCase();

const normalizeComparableHandle = (value?: string | null) =>
  normalizeComparableValue(value).replace(/^@+/, '');

const findMatchingBlockedAccount = (
  blockedAccounts: BlockedAccount[],
  {
    profileId,
    profileFirebaseUid,
    profileEmail,
    profileUsername,
    profileDisplayName,
    routeUsername,
    routeDisplayName,
  }: {
    profileId?: string;
    profileFirebaseUid?: string;
    profileEmail?: string;
    profileUsername?: string;
    profileDisplayName?: string;
    routeUsername?: string;
    routeDisplayName?: string;
  },
): BlockedAccount | null => {
  const normalizedProfileId = normalizeComparableValue(profileId);
  const normalizedProfileFirebaseUid = normalizeComparableValue(profileFirebaseUid);
  const normalizedProfileEmail = normalizeComparableValue(profileEmail);
  const candidateUsernames = new Set(
    [profileUsername, routeUsername]
      .map(normalizeComparableHandle)
      .filter(Boolean),
  );
  const candidateDisplayNames = new Set(
    [profileDisplayName, routeDisplayName]
      .map(normalizeComparableValue)
      .filter(Boolean),
  );

  for (const blockedAccount of blockedAccounts) {
    const blockedAccountId = normalizeComparableValue(blockedAccount.accountId);
    const blockedFirebaseUid = normalizeComparableValue(blockedAccount.firebaseUid);
    const blockedEmail = normalizeComparableValue(blockedAccount.email);
    const blockedUsername = normalizeComparableHandle(blockedAccount.username);
    const blockedDisplayName = normalizeComparableValue(blockedAccount.displayName);

    if (
      normalizedProfileId &&
      blockedAccountId &&
      blockedAccountId === normalizedProfileId
    ) {
      return blockedAccount;
    }

    if (
      normalizedProfileFirebaseUid &&
      blockedFirebaseUid &&
      blockedFirebaseUid === normalizedProfileFirebaseUid
    ) {
      return blockedAccount;
    }

    if (
      normalizedProfileEmail &&
      blockedEmail &&
      blockedEmail === normalizedProfileEmail
    ) {
      return blockedAccount;
    }

    if (blockedUsername && candidateUsernames.has(blockedUsername)) {
      return blockedAccount;
    }

    if (blockedDisplayName && candidateDisplayNames.has(blockedDisplayName)) {
      return blockedAccount;
    }
  }

  return null;
};

const CameraPickerIcon: React.FC = () => (
  <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
    <Path
      d="M4.5 8.5C4.5 7.67 5.17 7 6 7H8.1L9.3 5.5H14.7L15.9 7H18C18.83 7 19.5 7.67 19.5 8.5V17C19.5 17.83 18.83 18.5 18 18.5H6C5.17 18.5 4.5 17.83 4.5 17V8.5Z"
      stroke={Colors.accent.purpleLight}
      strokeWidth="1.8"
      strokeLinejoin="round"
      fill="none"
    />
    <Circle
      cx="12"
      cy="12.5"
      r="2.5"
      stroke={Colors.accent.purpleLight}
      strokeWidth="1.8"
    />
  </Svg>
);

const GalleryPickerIcon: React.FC = () => (
  <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
    <Rect
      x="4.5"
      y="5.5"
      width="15"
      height="13"
      rx="2.5"
      stroke={Colors.accent.purpleLight}
      strokeWidth="1.8"
      fill="none"
    />
    <Path
      d="M7.5 15L10.2 12.3C10.6 11.9 11.2 11.9 11.6 12.3L13.5 14.2C13.9 14.6 14.5 14.6 14.9 14.2L16.7 12.4C17.1 12 17.7 12 18.1 12.4L19.5 13.8"
      stroke={Colors.accent.purpleLight}
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    />
    <Path
      d="M9 9.25H9.01"
      stroke={Colors.accent.purpleLight}
      strokeWidth="2.2"
      strokeLinecap="round"
    />
  </Svg>
);

const CoverOptionIcon: React.FC<{
  name: string;
}> = ({name}) =>
  name === 'palette-swatch-outline' ? (
    <PaletteSwatchIcon size={22} color={Colors.accent.purpleLight} />
  ) : (
    <ImageOutlineIcon size={22} color={Colors.accent.purpleLight} />
  );

export const ProfileScreen: React.FC<ProfileScreenProps> = ({onSignOut: _onSignOut}) => {
  const {isDarkMode, themeMode} = useTheme();
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<ProfileRouteProp>();
  const insets = useSafeAreaInsets();
  const [authUser, setAuthUser] = useState<FirebaseAuthTypes.User | null>(
    () => auth().currentUser,
  );
  const [authReady, setAuthReady] = useState(Boolean(auth().currentUser));
  const user = authUser;
  const profileParams = route.params;
  const profileUserId = profileParams?.userId;
  const profileFirebaseUid = profileParams?.firebaseUid;
  const profileDisplayName =
    profileParams?.displayName || profileParams?.username || '';
  const profileIdentifier =
    profileFirebaseUid || profileUserId || '';
  const isOwnProfileFromRoute = Boolean(
    !profileIdentifier ||
      (profileFirebaseUid && profileFirebaseUid === user?.uid),
  );
  const initialProfile = useMemo(
    () =>
      isOwnProfileFromRoute
        ? getCachedProfile()
        : createFallbackProfile({
            displayName: profileDisplayName || 'Profile',
            firebaseUid: profileFirebaseUid,
            userId: profileUserId,
          }),
    [
      isOwnProfileFromRoute,
      profileDisplayName,
      profileFirebaseUid,
      profileUserId,
    ],
  );
  const initialProfilePosts = useMemo(
    () => (isOwnProfileFromRoute ? getCachedProfilePosts(user?.uid || 'me') : []),
    [isOwnProfileFromRoute, user?.uid],
  );

  const [activeTab, setActiveTab] = useState<ProfileTabKey>('posts');
  const [loadingProfile, setLoadingProfile] = useState(initialProfile ? false : true);
  const [refreshingProfile, setRefreshingProfile] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [savingCoverTheme, setSavingCoverTheme] = useState(false);
  const [profile, setProfile] = useState<BackendUser | null>(initialProfile);
  const [profilePosts, setProfilePosts] = useState<Post[]>(initialProfilePosts);
  const [hasResolvedProfilePosts, setHasResolvedProfilePosts] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    // Component lifecycle check
  }, [profileParams?.userId]);
  const [imageSourceTarget, setImageSourceTarget] = useState<'avatar' | 'cover' | null>(null);
  const [friendshipState, setFriendshipState] = useState<FriendshipState>({
    state: 'not_friends',
  });
  const [resolvingFriendship, setResolvingFriendship] = useState(false);
  const [processingFriendAction, setProcessingFriendAction] = useState(false);
  const [resolvingBlockedState, setResolvingBlockedState] = useState(false);
  const [processingUnblockAction, setProcessingUnblockAction] = useState(false);
  const [blockedAccount, setBlockedAccount] = useState<BlockedAccount | null>(null);
  const [showUnfriendModal, setShowUnfriendModal] = useState(false);
  const [processingUnfriend, setProcessingUnfriend] = useState(false);
  const [mutualFriends, setMutualFriends] = useState<MutualFriendUser[]>([]);
  const [mutualFriendsTotal, setMutualFriendsTotal] = useState(0);
  const [isShareProfileVisible, setIsShareProfileVisible] = useState(false);
  const [isCoverEditOptionsVisible, setIsCoverEditOptionsVisible] = useState(false);
  const [isCoverThemePickerVisible, setIsCoverThemePickerVisible] = useState(false);
  const isOwnProfile = useMemo(() => {
    if (isOwnProfileFromRoute) {
      return true;
    }

    if (profile?.firebaseUid && user?.uid && profile.firebaseUid === user.uid) {
      return true;
    }

    return false;
  }, [isOwnProfileFromRoute, profile?.firebaseUid, user?.uid]);
  const setHasSentFriendRequest = useNotificationStore(
    s => s.setHasSentFriendRequest,
  );
  const hasSentFriendRequest = useNotificationStore(
    s => s.hasSentFriendRequest,
  );

  useEffect(() => {
    const unsubscribe = auth().onAuthStateChanged(nextUser => {
      setAuthUser(nextUser);
      setAuthReady(true);
    });

    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!isOwnProfile || !initialProfile) {
      return;
    }

    setProfile(current => current ?? initialProfile);
    setLoadingProfile(false);
  }, [initialProfile, isOwnProfile]);

  useFocusEffect(
    useCallback(() => {
      if (!isOwnProfile) {
        return;
      }

      const cachedProfile = getCachedProfile();
      if (cachedProfile) {
        setProfile(cachedProfile);
        const cachedProfilePosts = normalizeProfilePosts(cachedProfile.profilePosts);
        const activeProfilePostIds = new Set(
          cachedProfilePosts
            .filter(post => post.isActive !== false)
            .map(post => post.id),
        );

        setProfilePosts(current =>
          current.filter(post => activeProfilePostIds.has(post.id)),
        );
      }
    }, [isOwnProfile]),
  );

  const loadProfile = useCallback(async () => {
    if (!authReady) {
      return;
    }

    if (!user) {
      setMessage('No authenticated user found.');
      setHasResolvedProfilePosts(true);
      setLoadingProfile(false);
      setRefreshingProfile(false);
      return;
    }

    const hasInitialProfile = Boolean(initialProfile && isOwnProfile);

    if (hasInitialProfile) {
      setRefreshingProfile(true);
    } else {
      setLoadingProfile(true);
    }

    try {
      const token = await user.getIdToken();
      const loadOwnProfile = async () => {
        const [profileResult, postsResult] = await Promise.allSettled([
          getMyProfile(token),
          postsApi.getMyPosts(token),
        ]);

        if (profileResult.status === 'rejected') {
          throw profileResult.reason;
        }

        const nextProfile = profileResult.value;
        const nextPosts =
          postsResult.status === 'fulfilled'
            ? normalizePosts(postsResult.value)
            : getCachedProfilePosts(user.uid);

        return {nextProfile, nextPosts};
      };

      const loadOtherProfile = async () => {
        const identifiers = Array.from(
          new Set(
            [
              profileUserId,
              profileFirebaseUid,
              profileIdentifier,
            ].filter(Boolean),
          ),
        ) as string[];

        let lastError: unknown = null;

        for (const identifier of identifiers) {
          try {
            const [profileResult, postsResult] = await Promise.allSettled([
              getUserProfile(token, identifier),
              postsApi.getPostsFeed(token, {
                authorId: identifier,
                limit: PROFILE_POSTS_INITIAL_LIMIT,
              }),
            ]);

            if (profileResult.status === 'rejected') {
              throw profileResult.reason;
            }

            const nextProfile = profileResult.value;
            const nextPosts =
              postsResult.status === 'fulfilled'
                ? normalizePosts(postsResult.value.posts)
                : getCachedProfilePosts(identifier);

            return {nextProfile, nextPosts};
          } catch (error) {
            lastError = error;
          }
        }

        throw lastError instanceof Error
          ? lastError
          : new Error('Unable to load profile.');
      };

      const {nextProfile, nextPosts} = isOwnProfile
        ? await loadOwnProfile()
        : await loadOtherProfile();

      setProfile(nextProfile);
      setProfilePosts(normalizePosts(nextPosts));
      setHasResolvedProfilePosts(true);
      setMessage(null);

      if (isOwnProfile) {
        setCachedProfile(nextProfile);
        setCachedProfilePosts(user.uid, normalizePosts(nextPosts));
      } else if (profileIdentifier) {
        setCachedProfilePosts(profileIdentifier, normalizePosts(nextPosts));
      }
    } catch {
      const fallbackProfile = createFallbackProfile({
        displayName: isOwnProfile
          ? user.displayName || user.email || 'Profile'
          : profileDisplayName || 'Profile',
        email: isOwnProfile ? user.email : '',
        firebaseUid: isOwnProfile ? user.uid : profileFirebaseUid,
        photoURL: isOwnProfile ? user.photoURL : '',
        userId: profileUserId,
      });

      setProfile(fallbackProfile);
      setProfilePosts([]);
      setHasResolvedProfilePosts(true);
      setMessage(null);
    } finally {
      setLoadingProfile(false);
      setRefreshingProfile(false);
    }
  }, [
    initialProfile,
    isOwnProfile,
    profileFirebaseUid,
    profileDisplayName,
    profileIdentifier,
    profileUserId,
    authReady,
    user,
  ]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  const syncFriendshipState = useCallback(async () => {
    if (isOwnProfile || !profile?.id) {
      return;
    }

    setResolvingFriendship(true);

    try {
      const nextState = await resolveFriendshipState(profile.id);
      setFriendshipState(nextState);
    } catch {
      // Keep the last known UI state if the refresh fails.
    } finally {
      setResolvingFriendship(false);
    }
  }, [isOwnProfile, profile?.id]);

  const syncBlockedState = useCallback(async () => {
    if (isOwnProfile) {
      setBlockedAccount(null);
      setResolvingBlockedState(false);
      return;
    }

    const hasResolvableTarget = Boolean(
      profile?.id ||
        profile?.firebaseUid ||
        profile?.username ||
        profile?.displayName ||
        profileParams?.username ||
        profileParams?.displayName,
    );

    if (!hasResolvableTarget) {
      return;
    }

    setResolvingBlockedState(true);

    try {
      const blockedAccounts = await loadBlockedAccounts();
      const matchedBlockedAccount = findMatchingBlockedAccount(blockedAccounts, {
        profileId: profile?.id,
        profileFirebaseUid: profile?.firebaseUid,
        profileEmail: profile?.email,
        profileUsername: profile?.username,
        profileDisplayName: profile?.displayName,
        routeUsername: profileParams?.username,
        routeDisplayName: profileParams?.displayName,
      });
      setBlockedAccount(matchedBlockedAccount);
    } catch {
      // Keep the most recent local block state on transient failures.
    } finally {
      setResolvingBlockedState(false);
    }
  }, [
    isOwnProfile,
    profile?.displayName,
    profile?.email,
    profile?.firebaseUid,
    profile?.id,
    profile?.username,
    profileParams?.displayName,
    profileParams?.username,
  ]);

  useFocusEffect(
    useCallback(() => {
      if (isOwnProfile || !profile?.id) {
        return;
      }

      void syncFriendshipState();
    }, [isOwnProfile, profile?.id, syncFriendshipState]),
  );

  useFocusEffect(
    useCallback(() => {
      if (isOwnProfile) {
        return;
      }

      void syncBlockedState();
    }, [isOwnProfile, syncBlockedState]),
  );

  // Fetch mutual friends for non-own profiles after profile loads
  useEffect(() => {
    if (isOwnProfile || !profile?.id) {
      setMutualFriends([]);
      setMutualFriendsTotal(0);
      return;
    }

    let cancelled = false;

    const loadMutual = async () => {
      try {
        const result = await fetchMutualFriends(profile.id, 1, 5);
        if (!cancelled) {
          setMutualFriends(result.items);
          setMutualFriendsTotal(result.total);
        }
      } catch {
        // non-critical — silently ignore
      }
    };

    void loadMutual();
    return () => {
      cancelled = true;
    };
  }, [isOwnProfile, profile?.id]);

  useEffect(() => {
    if (isOwnProfile) {
      setFriendshipState({state: 'not_friends'});
      setResolvingFriendship(false);
      setProcessingFriendAction(false);
      setBlockedAccount(null);
      setResolvingBlockedState(false);
      setProcessingUnblockAction(false);
    }
  }, [isOwnProfile]);

  const firstName = useMemo(() => {
    return (
      profile?.displayName?.split(' ').filter(Boolean)[0] ||
      profile?.email?.split('@')[0] ||
      (isOwnProfile ? user?.displayName?.split(' ').filter(Boolean)[0] : '') ||
      (isOwnProfile ? user?.email?.split('@')[0] : '') ||
      profileParams?.username ||
      'Friend'
    );
  }, [
    isOwnProfile,
    profile?.displayName,
    profile?.email,
    profileParams?.username,
    user?.displayName,
    user?.email,
  ]);

  const avatarLetter = firstName.charAt(0).toUpperCase();
  const selectedCoverTheme = resolveCoverThemePreset(profile?.coverTheme);
  const profileImage =
    profile?.photoURL ||
    profile?.googlePhotoURL ||
    user?.photoURL ||
    '';
  const coverImage = selectedCoverTheme ? '' : profile?.coverImg || '';
  const profileHeaderTitle =
    profile?.username ||
    profile?.displayName ||
    profileParams?.displayName ||
    'Profile';
  const shareableProfileContent = useMemo<SharedContentPayload | null>(() => {
    const resolvedUserId = profile?.id;

    if (!resolvedUserId) {
      return null;
    }

    return {
      contentType: 'profile',
      userId: resolvedUserId,
      username: profile?.username || profile?.email?.split('@')[0] || '',
      name:
        profile?.displayName ||
        user?.displayName ||
        profileParams?.displayName ||
        'Profile',
      profilePhoto: profileImage,
      bio: profile?.bio?.trim() || '',
      authorId: resolvedUserId,
      authorName:
        profile?.displayName ||
        user?.displayName ||
        profileParams?.displayName ||
        'Profile',
      authorAvatar: profileImage,
      thumbnailUrl: profileImage,
      caption: profile?.bio?.trim() || '',
    };
  }, [
    profile?.bio,
    profile?.displayName,
    profile?.email,
    profile?.id,
    profile?.username,
    profileImage,
    profileParams?.displayName,
    user?.displayName,
  ]);
  const safeProfilePosts = useMemo(
    () => normalizePosts(profilePosts).filter(post => post.isActive !== false),
    [profilePosts],
  );
  const profilePayloadPosts = useMemo(
    () => normalizeProfilePosts(profile?.profilePosts).filter(post => post.isActive !== false),
    [profile?.profilePosts],
  );
  const profileHighlights = Array.isArray(profile?.profileHighlights)
    ? profile.profileHighlights
    : [];
  const stats = {
    posts: hasResolvedProfilePosts
      ? Math.max(
          profile?.profileStats?.posts || 0,
          safeProfilePosts.length,
        )
      : Math.max(
          profile?.profileStats?.posts || 0,
          safeProfilePosts.length,
          profilePayloadPosts.length,
        ),
    friends: profile?.profileStats?.friends || 0,
  };
  const savedCount = profileHighlights.length;
  const bottomPad = NAV.height + NAV.bottomOffset + insets.bottom + 18;

  const gridPosts = useMemo(
    () => {
      const sourcePosts = hasResolvedProfilePosts
        ? safeProfilePosts
        : safeProfilePosts.length > 0
          ? safeProfilePosts
          : profilePayloadPosts;

      const filteredPosts = sourcePosts.filter(post => {
        if (post.isActive === false) return false;
        if (activeTab === 'images')
          return (
            ('postType' in post && post.postType === 'image') ||
            post.mediaType === 'image'
          );
        if (activeTab === 'videos')
          return (
            ('postType' in post && post.postType === 'video') ||
            post.mediaType === 'video'
          );
        return true;
      });

      return filteredPosts
        .filter(post => post.isActive !== false)
        .map(post => ({
          id: post.id,
          image:
            ('image' in post ? post.image : undefined) ||
            post.thumbnailUrl ||
            ('imageUrl' in post ? post.imageUrl : undefined) ||
            post.mediaUrl ||
            '',
          caption: 'caption' in post ? post.caption : undefined,
          mediaUrl: post.mediaUrl,
          mediaType: post.mediaType,
          isActive: post.isActive,
          postType:
            ('postType' in post ? post.postType : undefined) ||
            (post.mediaType === 'video'
              ? 'video'
              : post.mediaType === 'image'
                ? 'image'
                : 'text'),
          thumbnailUrl: post.thumbnailUrl,
          textStyle: 'textStyle' in post ? post.textStyle : undefined,
        }));
    },
    [hasResolvedProfilePosts, profilePayloadPosts, safeProfilePosts],
  );
  const visibleGridPosts = useMemo(
    () => (blockedAccount ? [] : gridPosts),
    [blockedAccount, gridPosts],
  );

  const handlePickPhoto = useCallback(
    async (target: 'avatar' | 'cover', source: 'camera' | 'gallery') => {
      if (!user || !isOwnProfile) {
        setMessage('No authenticated user found.');
        return;
      }

      if ((target === 'cover' && uploadingCover) || (target === 'avatar' && uploadingPhoto)) {
        return;
      }

      try {
        if (source === 'camera') {
          const granted = await requestCameraPermission();

          if (!granted) {
            setMessage('Camera permission is required to capture an image.');
            return;
          }
        }

        const response =
          source === 'camera'
            ? await launchCamera({
                mediaType: 'photo',
                quality: 0.9,
                saveToPhotos: false,
                presentationStyle: 'fullScreen',
              })
            : await launchImageLibrary({
                mediaType: 'photo',
                selectionLimit: 1,
                quality: 0.9,
                presentationStyle: 'fullScreen',
              });

        if (response.didCancel) {
          return;
        }

        if (response.errorCode || response.errorMessage) {
          setMessage(response.errorMessage || 'Unable to open image library.');
          return;
        }

        const asset = response.assets?.[0];

        if (!asset?.uri) {
          setMessage(
            target === 'cover'
              ? 'Unable to select a cover image.'
              : 'Unable to select profile picture.',
          );
          return;
        }

        const cropTarget: CropTarget = target;
        const {requestId, result} = createImageCropRequest({
          asset: {
            uri: asset.uri,
            type: asset.type || 'image/jpeg',
            name: asset.fileName || `${target}-${Date.now()}.jpg`,
          },
          target: cropTarget,
        });

        navigation.navigate('CropImage', {requestId});

        const croppedAsset = await result;

        if (!croppedAsset?.uri) {
          return;
        }

        const previousProfileImage = profile?.photoURL || '';
        const previousCoverImage = profile?.coverImg || '';
        const previousCoverTheme = profile?.coverTheme || '';

        if (target === 'cover') {
          setUploadingCover(true);
          if (profile) {
            const optimisticProfile = {
              ...profile,
              coverImg: croppedAsset.uri,
              coverTheme: '',
            };
            setProfile(optimisticProfile);
            setCachedProfile(optimisticProfile);
          }
        } else {
          setUploadingPhoto(true);
          if (profile) {
            const optimisticProfile = {
              ...profile,
              photoURL: croppedAsset.uri,
            };
            setProfile(optimisticProfile);
            setCachedProfile(optimisticProfile);
          }
        }

        setMessage(null);

        try {
          const token = await user.getIdToken();
          const nextImageUrl = await (
            target === 'cover' ? uploadCoverPhoto : uploadProfilePhoto
          )(token, {
            uri: croppedAsset.uri,
            type: croppedAsset.type,
            name: croppedAsset.name,
          });

          const updatedProfile = await updateMyProfile(
            token,
            target === 'cover'
              ? {coverImg: nextImageUrl, coverTheme: ''}
              : {photoURL: nextImageUrl},
          );

          setProfile(updatedProfile);
          setCachedProfile(updatedProfile);
        } catch (error) {
          setProfile(current =>
            current
              ? {
                  ...current,
                  photoURL: previousProfileImage,
                  coverImg: previousCoverImage,
                  coverTheme: previousCoverTheme,
                }
              : current,
          );
          throw error;
        } finally {
          await cleanupCroppedImage(croppedAsset.cleanupUri);
        }
      } catch (error) {
        setMessage(
          error instanceof Error
            ? error.message
            : target === 'cover'
              ? 'Unable to update cover image.'
              : 'Unable to upload profile picture.',
        );
      } finally {
        setUploadingPhoto(false);
        setUploadingCover(false);
      }
    },
    [isOwnProfile, navigation, profile, uploadingCover, uploadingPhoto, user],
  );

  const closeCoverThemePicker = useCallback(() => {
    setIsCoverThemePickerVisible(false);
  }, []);

  const closeCoverEditOptions = useCallback(() => {
    setIsCoverEditOptionsVisible(false);
  }, []);

  const handleOpenCoverThemePicker = useCallback(() => {
    if (!isOwnProfile || uploadingCover || savingCoverTheme) {
      return;
    }

    setIsCoverThemePickerVisible(true);
  }, [isOwnProfile, savingCoverTheme, uploadingCover]);

  const handleOpenCoverEditOptions = useCallback(() => {
    if (!isOwnProfile || uploadingCover || savingCoverTheme) {
      return;
    }

    closeCoverThemePicker();
    setIsCoverEditOptionsVisible(true);
  }, [closeCoverThemePicker, isOwnProfile, savingCoverTheme, uploadingCover]);

  const handleSelectCoverTheme = useCallback(
    async (theme: CoverThemePreset) => {
      if (!user || !isOwnProfile || savingCoverTheme || !profile) {
        return;
      }

      const previousCoverImage = profile.coverImg || '';
      const previousCoverTheme = profile.coverTheme || '';
      const optimisticProfile = {
        ...profile,
        coverImg: '',
        coverTheme: theme.id,
      };

      setProfile(optimisticProfile);
      setCachedProfile(optimisticProfile);
      setMessage(null);
      closeCoverEditOptions();
      closeCoverThemePicker();
      setSavingCoverTheme(true);

      try {
        const token = await user.getIdToken();
        const updatedProfile = await updateMyProfile(token, {
          coverImg: '',
          coverTheme: theme.id,
        });

        setProfile(updatedProfile);
        setCachedProfile(updatedProfile);
      } catch (error) {
        const revertedProfile = {
          ...optimisticProfile,
          coverImg: previousCoverImage,
          coverTheme: previousCoverTheme,
        };

        setProfile(revertedProfile);
        setCachedProfile(revertedProfile);
        setMessage(
          error instanceof Error
            ? error.message
            : 'Unable to update cover theme.',
        );
      } finally {
        setSavingCoverTheme(false);
      }
    },
    [
      closeCoverEditOptions,
      closeCoverThemePicker,
      isOwnProfile,
      profile,
      savingCoverTheme,
      user,
    ],
  );

  const promptForImageSource = useCallback(
    (target: 'avatar' | 'cover') => {
      if (!isOwnProfile) {
        return;
      }

      closeCoverThemePicker();
      closeCoverEditOptions();
      setImageSourceTarget(target);
    },
    [closeCoverEditOptions, closeCoverThemePicker, isOwnProfile],
  );

  const closeImageSourceModal = useCallback(() => {
    setImageSourceTarget(null);
  }, []);

  const handleSelectCoverEditOption = useCallback(
    (option: 'image' | 'gradient') => {
      closeCoverEditOptions();

      if (option === 'gradient') {
        requestAnimationFrame(() => {
          setIsCoverThemePickerVisible(true);
        });
        return;
      }

      requestAnimationFrame(() => {
        setImageSourceTarget('cover');
      });
    },
    [closeCoverEditOptions],
  );

  const handleSelectImageSource = useCallback(
    async (source: 'camera' | 'gallery') => {
      if (!imageSourceTarget) {
        return;
      }

      const target = imageSourceTarget;
      closeImageSourceModal();
      await handlePickPhoto(target, source);
    },
    [closeImageSourceModal, handlePickPhoto, imageSourceTarget],
  );

  const handleMessageUser = useCallback(() => {
    if (!profile?.id) {
      setMessage('Unable to open messages for this profile right now.');
      return;
    }

    navigation.navigate('Messenger', {
      participantUserId: profile.id,
      participantDisplayName:
        profile.displayName || profile.username || 'User',
    });
  }, [navigation, profile?.displayName, profile?.id, profile?.username]);

  const handleShareProfile = useCallback(() => {
    if (!shareableProfileContent?.userId) {
      setMessage('Unable to share this profile right now.');
      return;
    }

    setIsShareProfileVisible(true);
  }, [shareableProfileContent?.userId]);

  const primaryActionLabel = useMemo(() => {
    if (isOwnProfile) {
      return 'Edit profile';
    }

    if (resolvingBlockedState) {
      return 'Loading...';
    }

    if (blockedAccount) {
      return 'Unblock';
    }

    if (resolvingFriendship) {
      return 'Loading...';
    }

    if (friendshipState.state === 'outgoing_pending') {
      return 'Cancel Request';
    }

    if (friendshipState.state === 'incoming_pending') {
      return 'Accept Request';
    }

    if (friendshipState.state === 'friends') {
      return 'Unfriend';
    }

    return 'Add Friend';
  }, [
    blockedAccount,
    friendshipState.state,
    isOwnProfile,
    resolvingBlockedState,
    resolvingFriendship,
  ]);

  const isPrimaryActionDisabled =
    (!isOwnProfile && (resolvingFriendship || resolvingBlockedState)) ||
    processingFriendAction ||
    processingUnblockAction;

  const handlePrimaryAction = useCallback(async () => {
    if (isOwnProfile) {
      navigation.navigate('Settings', {screen: 'EditProfile'});
      return;
    }

    if (blockedAccount?.id) {
      setProcessingUnblockAction(true);
      try {
        await unblockAccount(blockedAccount.id);
        setBlockedAccount(null);
        showToast(`Unblocked ${firstName}.`, 'success');
        await syncFriendshipState();
      } catch (error) {
        showToast(
          error instanceof Error
            ? error.message
            : 'Unable to unblock this account right now.',
          'error'
        );
      } finally {
        setProcessingUnblockAction(false);
      }
      return;
    }

    if (!profile?.id) {
      return;
    }

    // Friends → show unfriend confirmation modal
    if (friendshipState.state === 'friends') {
      setShowUnfriendModal(true);
      return;
    }

    if (friendshipState.state === 'outgoing_pending') {
      if (!friendshipState.requestId) {
        await syncFriendshipState();
        return;
      }

      await cancelOutgoingFriendRequest(friendshipState.requestId);
      setFriendshipState({state: 'not_friends'});
      setHasSentFriendRequest(false);
      return;
    }

    setProcessingFriendAction(true);

    try {
      if (friendshipState.state === 'incoming_pending') {
        if (!friendshipState.requestId) {
          await syncFriendshipState();
          return;
        }

        await respondToFriendRequest(friendshipState.requestId, 'accept');
        setFriendshipState({state: 'friends'});
        showToast('Friend request accepted. You can message now.', 'success');
        return;
      }

      const request = await sendFriendRequest(profile.id);
      setHasSentFriendRequest(true);

      if (request.status === 'accepted') {
        setFriendshipState({state: 'friends'});
        showToast('You are now friends.', 'success');
        return;
      }

      setFriendshipState({state: 'outgoing_pending', requestId: request.id});
      showToast('Friend request sent.', 'success');
    } catch (error) {
      const fallbackMessage =
        error instanceof Error
          ? error.message
          : 'Unable to complete friend request action.';
      setFriendshipState(current => inferStateFromError(fallbackMessage, current));
      showToast(fallbackMessage, 'error');
      await syncFriendshipState();
    } finally {
      setProcessingFriendAction(false);
    }
  }, [
    blockedAccount?.id,
    firstName,
    friendshipState,
    isOwnProfile,
    navigation,
    profile?.id,
    setHasSentFriendRequest,
    syncFriendshipState,
  ]);

  const handleConfirmUnfriend = useCallback(async () => {
    if (!profile?.id) {
      return;
    }

    setProcessingUnfriend(true);
    try {
      await unfriendUser(profile.id);
      setFriendshipState({state: 'not_friends'});
      setMutualFriends([]);
      setMutualFriendsTotal(0);
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Unable to unfriend right now.',
        'error'
      );
    } finally {
      setProcessingUnfriend(false);
      setShowUnfriendModal(false);
    }
  }, [profile?.id]);

  const screenStyle = [
    styles.screen,
    !isDarkMode ? {backgroundColor: '#FFFFFF'} : null,
  ];
  const headerContainerStyle = [
    styles.headerContainer,
    {paddingTop: insets.top},
    !isDarkMode
      ? {
          backgroundColor: '#FFFFFF',
          borderBottomWidth: 1,
          borderBottomColor: 'rgba(11,13,18,0.08)',
        }
      : null,
  ];
  const headerIconButtonStyle = [
    styles.headerIconButton,
    !isDarkMode
      ? {
          borderRadius: 19,
          backgroundColor: 'rgba(11,13,18,0.05)',
          borderWidth: 1,
          borderColor: 'rgba(11,13,18,0.12)',
        }
      : null,
  ];
  const headerIconColor = isDarkMode ? '#FFFFFF' : '#0B0D12';
  const sectionBlockStyle = [
    styles.sectionBlock,
    !isDarkMode
      ? {
          marginTop: spacing.sm,
          borderRadius: 24,
          borderWidth: 1,
          borderColor: 'rgba(11,13,18,0.08)',
          backgroundColor: '#FFFFFF',
          paddingHorizontal: spacing.sm,
          paddingTop: spacing.md,
          paddingBottom: spacing.sm,
        }
      : null,
  ];
  const contentContainerStyle = [
    styles.content,
    {
      paddingTop: insets.top + HEADER.height + spacing.sm,
      paddingBottom: bottomPad,
    },
  ];
  const canRenderProfileContent = Boolean(profile) && (isOwnProfile || hasResolvedProfilePosts);
  const showProfileSkeleton =
    !canRenderProfileContent &&
    (!authReady || loadingProfile || refreshingProfile || !hasResolvedProfilePosts);

  const renderStateScreen = (stateTitle?: string, stateText?: string) => (
    <SafeAreaView key={themeMode} style={screenStyle}>
      <StatusBar
        translucent
        backgroundColor={isDarkMode ? 'transparent' : '#FFFFFF'}
        barStyle={isDarkMode ? 'light-content' : 'dark-content'}
      />
      <View style={headerContainerStyle}>
        {isDarkMode ? (
          <BlurView
            style={styles.absoluteFill}
            blurType="dark"
            blurAmount={15}
            reducedTransparencyFallbackColor="#0D0D0F"
          />
        ) : null}
        {isOwnProfile ? (
          <View style={styles.headerSpacer} />
        ) : (
          <Pressable
            style={headerIconButtonStyle}
            onPress={() => navigation.goBack()}>
            <BackIcon color={headerIconColor} />
          </Pressable>
        )}
        <Text style={styles.headerTitle}>
          {isOwnProfile ? '' : profileHeaderTitle}
        </Text>
        <View style={styles.headerSpacer} />
      </View>
      <View style={styles.stateWrap}>
        {stateTitle ? (
          <Text style={styles.stateTitle}>{stateTitle}</Text>
        ) : (
          <ActivityIndicator color={Colors.accent.purple} size="large" />
        )}
        {stateText ? <Text style={styles.stateText}>{stateText}</Text> : null}
      </View>
    </SafeAreaView>
  );

  if (!loadingProfile && !refreshingProfile && !profile && !isOwnProfile) {
    return renderStateScreen(
      'Profile unavailable',
      message || 'Unable to load this profile right now.',
    );
  }

  return (
    <SafeAreaView key={themeMode} style={screenStyle}>
      <StatusBar
        translucent
        backgroundColor={isDarkMode ? 'transparent' : '#FFFFFF'}
        barStyle={isDarkMode ? 'light-content' : 'dark-content'}
      />
      {isDarkMode ? (
        <LinearGradient
          colors={['rgba(13,13,15,0.16)', 'rgba(13,13,15,0.68)', 'rgba(13,13,15,0.94)']}
          style={styles.absoluteFill}
          pointerEvents="none"
        />
      ) : null}

      <View style={headerContainerStyle}>
        {isOwnProfile ? (
          <View style={styles.headerSpacer} />
        ) : (
          <Pressable
            style={headerIconButtonStyle}
            onPress={() => navigation.goBack()}>
            <BackIcon color={headerIconColor} />
          </Pressable>
        )}
        <Text style={styles.headerTitle}>{isOwnProfile ? '' : profileHeaderTitle}</Text>
        {isOwnProfile ? (
          <View style={styles.headerActions}>
            <TouchableOpacity
              style={headerIconButtonStyle}
              activeOpacity={0.7}
              onPress={() => navigation.navigate('Settings')}>
              <SettingsIcon color={headerIconColor} />
            </TouchableOpacity>

          </View>
        ) : (
          <View style={styles.headerActions}>
            <TouchableOpacity
              style={styles.headerIconButton}
              activeOpacity={0.7}
              onPress={handleShareProfile}>
              <ShareIcon />
            </TouchableOpacity>
          </View>
        )}
      </View>

      <ScrollView
        contentContainerStyle={contentContainerStyle}
        showsVerticalScrollIndicator={false}>
        {showProfileSkeleton ? (
          <ProfileScreenSkeleton />
        ) : (
          <ProfileHero
            displayName={
              profile?.displayName || user?.displayName || 'Authenticated User'
            }
            profileMeta={
              profile?.username || profile?.email || 'Creator profile'
            }
            bio={profile?.bio?.trim() || DEFAULT_PROFILE_BIO}
            profileImage={profileImage}
            coverImage={coverImage}
            coverThemeId={selectedCoverTheme?.id}
            avatarLetter={avatarLetter}
            postsCount={stats.posts}
            friendsCount={stats.friends}
            savedCount={savedCount}
            isAvatarInteractive={isOwnProfile}
            isUploadingPhoto={uploadingPhoto}
            isUploadingCover={uploadingCover}
            isSavingCoverTheme={savingCoverTheme}
            primaryActionLabel={primaryActionLabel}
            secondaryActionLabel={isOwnProfile ? 'Share profile' : 'Message'}
            isPrimaryActionDisabled={isPrimaryActionDisabled}
            isPrimaryActionLoading={processingFriendAction || processingUnblockAction}
            onPressPrimaryAction={handlePrimaryAction}
            onPressSecondaryAction={
              isOwnProfile
                ? handleShareProfile
                : handleMessageUser
            }
            canEditProfilePhoto={isOwnProfile}
            canEditCoverImage={isOwnProfile}
            canEditCoverTheme={isOwnProfile}
            onPressAvatar={
              isOwnProfile ? () => promptForImageSource('avatar') : undefined
            }
            onPressHero={
              isOwnProfile ? handleOpenCoverEditOptions : undefined
            }
            onPressCoverEdit={
              isOwnProfile ? handleOpenCoverEditOptions : undefined
            }
            onPressFriendsCount={() => {
              navigation.navigate('FriendsList', {
                userId: isOwnProfile ? undefined : profile?.id,
                type: 'friends',
                title: isOwnProfile ? 'Your Friends' : `${profile?.displayName}'s Friends`,
              });
            }}
            onPressSavedCount={
              isOwnProfile
                ? () => navigation.navigate('Settings', {screen: 'SavedPosts'})
                : undefined
            }
            mutualFriendsData={
              !isOwnProfile && mutualFriendsTotal > 0
                ? {mutualFriends, totalCount: mutualFriendsTotal}
                : undefined
            }
            onPressMutualFriends={() => {
              navigation.navigate('FriendsList', {
                userId: profile?.id,
                type: 'mutual',
                title: 'Mutual Friends',
              });
            }}
          />
        )}

        {/* Suggested Users */}
        {!showProfileSkeleton &&
        !isOwnProfile &&
        (friendshipState.state === 'outgoing_pending' || hasSentFriendRequest) ? (
          <View style={{ paddingTop: spacing.md }}>
            <SuggestedUsersRow />
          </View>
        ) : null}

        {!showProfileSkeleton && message ? (
          <ProfileMessageBanner
            message={message}
            onDismiss={() => setMessage(null)}
          />
        ) : null}

        <View style={sectionBlockStyle}>
          {showProfileSkeleton ? null : (
            <>
              <ProfileTabs activeTab={activeTab} onChangeTab={setActiveTab} />
              <ProfilePostGrid
                loading={loadingProfile || refreshingProfile || !hasResolvedProfilePosts}
                activeTab={activeTab}
                posts={visibleGridPosts}
                onPressPost={(postId, tab) =>
                  navigation.navigate('Posts', {
                    source: 'profile',
                    initialPostId: postId,
                    filter: tab === 'videos' ? 'videos' : tab === 'images' ? 'images' : 'all',
                    userId: profile?.id,
                    firebaseUid: profile?.firebaseUid,
                    title: profile?.displayName || 'Posts',
                    displayName: profile?.displayName,
                  })
                }
              />
            </>
          )}
        </View>
      </ScrollView>

      <ShareContentModal
        visible={isShareProfileVisible}
        sharedContent={shareableProfileContent || undefined}
        onClose={() => setIsShareProfileVisible(false)}
      />

      <CoverThemePickerModal
        visible={isCoverThemePickerVisible}
        selectedThemeId={selectedCoverTheme?.id}
        disabled={savingCoverTheme || uploadingCover}
        onClose={closeCoverThemePicker}
        onSelectTheme={theme => void handleSelectCoverTheme(theme)}
      />

      <Modal
        visible={isCoverEditOptionsVisible}
        transparent
        animationType="fade"
        onRequestClose={closeCoverEditOptions}>
        <View style={styles.popupOverlay}>
          <Pressable style={styles.popupBackdrop} onPress={closeCoverEditOptions} />
          <View style={styles.popupSheet}>
            <View style={styles.popupHandle} />
            <View style={styles.popupHeader}>
              <View>
                <Text style={styles.popupEyebrow}>Edit Cover</Text>
                <Text style={styles.popupTitle}>Update profile cover</Text>
                <Text style={styles.popupSubtitle}>
                  Choose how you want your cover area to appear.
                </Text>
              </View>
              <Pressable
                hitSlop={10}
                onPress={closeCoverEditOptions}
                style={styles.popupCloseButton}>
                <Text style={styles.popupCloseButtonText}>X</Text>
              </Pressable>
            </View>

            <View style={styles.popupOptionStack}>
              <Pressable
                style={styles.popupOptionButton}
                onPress={() => handleSelectCoverEditOption('image')}>
                <View style={styles.popupActionContent}>
                  <CoverOptionIcon name="image-outline" />
                  <Text style={styles.popupActionText}>Choose Cover Image</Text>
                </View>
              </Pressable>

              <Pressable
                style={styles.popupOptionButton}
                onPress={() => handleSelectCoverEditOption('gradient')}>
                <View style={styles.popupActionContent}>
                  <CoverOptionIcon name="palette-swatch-outline" />
                  <Text style={styles.popupActionText}>Choose Gradient/Color Palette</Text>
                </View>
              </Pressable>
            </View>

            <Pressable style={styles.popupCancelButton} onPress={closeCoverEditOptions}>
              <LinearGradient
                colors={['rgba(255,255,255,0.08)', 'rgba(255,255,255,0.02)']}
                start={{x: 0, y: 0}}
                end={{x: 1, y: 1}}
                style={styles.popupCancelButtonGradient}>
                <Text style={styles.popupCancelText}>Cancel</Text>
              </LinearGradient>
            </Pressable>
          </View>
        </View>
      </Modal>

      <Modal
        visible={Boolean(imageSourceTarget)}
        transparent
        animationType="fade"
        onRequestClose={closeImageSourceModal}>
        <View style={styles.popupOverlay}>
          <Pressable style={styles.popupBackdrop} onPress={closeImageSourceModal} />
          <View style={styles.popupSheet}>
            <View style={styles.popupHandle} />
            <View style={styles.popupHeader}>
              <View>
                <Text style={styles.popupEyebrow}>Choose Source</Text>
                <Text style={styles.popupTitle}>
                  {imageSourceTarget === 'cover' ? 'Update cover photo' : 'Update profile picture'}
                </Text>
                <Text style={styles.popupSubtitle}>
                  Pick how you want to add the image.
                </Text>
              </View>
              <Pressable
                hitSlop={10}
                onPress={closeImageSourceModal}
                style={styles.popupCloseButton}>
                <Text style={styles.popupCloseButtonText}>X</Text>
              </Pressable>
            </View>

            <View style={styles.popupActionRow}>
              <Pressable
                style={styles.popupActionButton}
                onPress={() => void handleSelectImageSource('gallery')}>
                <View style={styles.popupActionContent}>
                  <GalleryPickerIcon />
                  <Text style={styles.popupActionText}>Gallery</Text>
                </View>
              </Pressable>

              <Pressable
                style={styles.popupActionButton}
                onPress={() => void handleSelectImageSource('camera')}>
                <View style={styles.popupActionContent}>
                  <CameraPickerIcon />
                  <Text style={styles.popupActionText}>Camera</Text>
                </View>
              </Pressable>
            </View>

            <Pressable style={styles.popupCancelButton} onPress={closeImageSourceModal}>
              <LinearGradient
                colors={['rgba(255,255,255,0.08)', 'rgba(255,255,255,0.02)']}
                start={{x: 0, y: 0}}
                end={{x: 1, y: 1}}
                style={styles.popupCancelButtonGradient}>
                <Text style={styles.popupCancelText}>Cancel</Text>
              </LinearGradient>
            </Pressable>
          </View>
        </View>
      </Modal>

      <UnfriendModal
        visible={showUnfriendModal}
        displayName={profile?.displayName || 'this user'}
        processing={processingUnfriend}
        onCancel={() => setShowUnfriendModal(false)}
        onConfirm={() => void handleConfirmUnfriend()}
      />
    </SafeAreaView>
  );
};
