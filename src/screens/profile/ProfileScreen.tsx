import auth from '@react-native-firebase/auth';
import {useFocusEffect, useNavigation, useRoute} from '@react-navigation/native';
import {type RouteProp} from '@react-navigation/native';
import {type NativeStackNavigationProp} from '@react-navigation/native-stack';
import {BlurView} from '@react-native-community/blur';
import LinearGradient from 'react-native-linear-gradient';
import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {SafeAreaView, ScrollView, StatusBar, TouchableOpacity, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {ProfileHero} from '../../components/profile/ProfileHero';
import {BackIcon, SettingsIcon} from '../../components/profile/ProfileIcons';
import {ProfileMessageBanner} from '../../components/profile/ProfileMessageBanner';
import {ProfilePostGrid} from '../../components/profile/ProfilePostGrid';
import {type ProfileTabKey, ProfileTabs} from '../../components/profile/ProfileTabs';
import {HEADER, NAV} from '../../global/constants';
import {type RootStackParamList} from '../../navigation/RootNavigator';
import {postsApi} from '../../api/postsApi';
import {type BackendUser} from '../../services/backendAuth';
import {
  resolveFriendshipState,
  respondToFriendRequest,
  sendFriendRequest,
  type FriendshipState,
} from '../../services/friends';
import {launchImageLibrary} from '../../services/mediaPicker';
import {
  getCachedProfile,
  getMyProfile,
  getProfileById,
  setCachedProfile,
  uploadProfilePhoto,
} from '../../services/profile';
import {spacing} from '../../theme';
import {type Post} from '../../types';
import {profileScreenStyles as styles} from './ProfileScreen.style';

type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'Profile'>;
type ProfileRouteProp = RouteProp<RootStackParamList, 'Profile'>;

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

  if (normalized.includes('friend request auto-accepted')) {
    return {state: 'friends'};
  }

  return currentState;
};

export const ProfileScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<ProfileRouteProp>();
  const insets = useSafeAreaInsets();
  const user = auth().currentUser;
  const initialProfile = getCachedProfile();
  const requestedUserId = route.params?.userId?.trim() || '';
  const isOwnProfile = !requestedUserId || requestedUserId === initialProfile?.id;
  const [activeTab, setActiveTab] = useState<ProfileTabKey>('grid');
  const [loadingProfile, setLoadingProfile] = useState(initialProfile && isOwnProfile ? false : true);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [profile, setProfile] = useState<BackendUser | null>(initialProfile && isOwnProfile ? initialProfile : null);
  const [profilePosts, setProfilePosts] = useState<Post[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [friendshipState, setFriendshipState] = useState<FriendshipState>({state: 'not_friends'});
  const [resolvingFriendship, setResolvingFriendship] = useState(false);
  const [processingFriendAction, setProcessingFriendAction] = useState(false);

  useEffect(() => {
    if (!initialProfile || !isOwnProfile) {
      return;
    }

    setProfile(currentProfile => currentProfile ?? initialProfile);
    setLoadingProfile(false);
  }, [initialProfile, isOwnProfile]);

  useEffect(() => {
    if (isOwnProfile) {
      setFriendshipState({state: 'not_friends'});
      setResolvingFriendship(false);
      setProcessingFriendAction(false);
    }
  }, [isOwnProfile]);

  useFocusEffect(
    useCallback(() => {
      if (!isOwnProfile) {
        return;
      }

      const cachedProfile = getCachedProfile();

      if (cachedProfile) {
        setProfile(cachedProfile);
      }
    }, [isOwnProfile]),
  );

  const syncFriendshipState = useCallback(async () => {
    if (isOwnProfile || !requestedUserId) {
      return;
    }

    setResolvingFriendship(true);

    try {
      const nextState = await resolveFriendshipState(requestedUserId);
      setFriendshipState(nextState);
    } catch {
      // We keep last known UI state if this refresh fails.
    } finally {
      setResolvingFriendship(false);
    }
  }, [isOwnProfile, requestedUserId]);

  useFocusEffect(
    useCallback(() => {
      if (isOwnProfile || !requestedUserId) {
        return;
      }

      syncFriendshipState().catch(() => {});
    }, [isOwnProfile, requestedUserId, syncFriendshipState]),
  );

  useEffect(() => {
    let cancelled = false;
    const hasInitialOwnProfile = isOwnProfile && Boolean(initialProfile);

    const loadProfile = async () => {
      if (!user) {
        setMessage('No authenticated user found.');
        setLoadingProfile(false);
        return;
      }

      if (!hasInitialOwnProfile) {
        setLoadingProfile(true);
      }

      try {
        const token = await user.getIdToken();

        if (isOwnProfile) {
          const [nextProfile, nextPosts] = await Promise.all([getMyProfile(token), postsApi.getMyPosts(token)]);

          if (cancelled) {
            return;
          }

          setProfile(nextProfile);
          setProfilePosts(nextPosts);
          setCachedProfile(nextProfile);
          setMessage(null);
          return;
        }

        const nextProfile = await getProfileById(token, requestedUserId);

        if (cancelled) {
          return;
        }

        setProfile(nextProfile);
        setProfilePosts([]);
        setMessage(null);
      } catch (error) {
        if (!cancelled) {
          setMessage(error instanceof Error ? error.message : 'Unable to load profile.');
        }
      } finally {
        if (!cancelled) {
          setLoadingProfile(false);
        }
      }
    };

    loadProfile().catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [initialProfile, isOwnProfile, requestedUserId, user]);

  const firstName = useMemo(() => {
    return (
      profile?.displayName?.split(' ').filter(Boolean)[0] ||
      profile?.email?.split('@')[0] ||
      (isOwnProfile ? user?.displayName?.split(' ').filter(Boolean)[0] : '') ||
      (isOwnProfile ? user?.email?.split('@')[0] : '') ||
      route.params?.username ||
      'Friend'
    );
  }, [isOwnProfile, profile?.displayName, profile?.email, route.params?.username, user?.displayName, user?.email]);

  const avatarLetter = firstName.charAt(0).toUpperCase();
  const profileImage = isOwnProfile
    ? profile?.profileImage || profile?.googlePhotoURL || profile?.photoURL || user?.photoURL || ''
    : profile?.profileImage || profile?.googlePhotoURL || profile?.photoURL || '';
  const bottomPad = NAV.height + NAV.bottomOffset + insets.bottom + 18;
  const stats = {
    posts: isOwnProfile ? profilePosts.length : profile?.profileStats?.posts || profile?.profilePosts?.length || 0,
    friends: profile?.profileStats?.friends || 0,
  };
  const savedCount = profile?.profileHighlights?.length || 0;
  const gridPosts = useMemo(
    () =>
      isOwnProfile
        ? profilePosts
            .filter(post => post.mediaType === 'image' || post.mediaType === 'video')
            .map(post => ({
              id: post.id,
              image: post.thumbnailUrl || post.imageUrl || post.mediaUrl || '',
              mediaUrl: post.mediaUrl,
              mediaType: post.mediaType,
              thumbnailUrl: post.thumbnailUrl,
            }))
        : profile?.profilePosts || [],
    [isOwnProfile, profile?.profilePosts, profilePosts],
  );

  const handlePickPhoto = async () => {
    if (!isOwnProfile) {
      return;
    }

    if (!user) {
      setMessage('No authenticated user found.');
      return;
    }

    try {
      const response = await launchImageLibrary({
        mediaType: 'photo',
        selectionLimit: 1,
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
        setMessage('Unable to select profile picture.');
        return;
      }

      setUploadingPhoto(true);
      setMessage(null);

      const token = await user.getIdToken();
      const nextPhotoUrl = await uploadProfilePhoto(token, {
        uri: asset.uri,
        type: asset.type || 'image/jpeg',
        name: asset.fileName || `profile-${Date.now()}.jpg`,
      });

      const nextProfile = profile
        ? {...profile, profileImage: nextPhotoUrl}
        : ({
            id: '',
            firebaseUid: user.uid,
            email: user.email || '',
            displayName: user.displayName || 'Authenticated User',
            photoURL: user.photoURL || '',
            profileImage: nextPhotoUrl,
            fcmToken: '',
            provider: '',
            emailVerified: Boolean(user.emailVerified),
            lastLoginAt: '',
            createdAt: '',
            updatedAt: '',
          } as BackendUser);

      setProfile(nextProfile);
      setCachedProfile(nextProfile);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to upload profile picture.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleOpenPosts = useCallback(
    (postId?: string, tab: ProfileTabKey = 'grid') => {
      navigation.navigate('Posts', {
        filter: tab === 'videos' ? 'videos' : 'all',
        initialPostId: postId,
        source: 'profile',
        title: isOwnProfile ? 'Posts' : profile?.displayName || 'Posts',
        userId: isOwnProfile ? undefined : requestedUserId,
      });
    },
    [isOwnProfile, navigation, profile?.displayName, requestedUserId],
  );

  const primaryActionLabel = useMemo(() => {
    if (isOwnProfile) {
      return 'Edit profile';
    }

    if (resolvingFriendship) {
      return 'Loading...';
    }

    if (friendshipState.state === 'outgoing_pending') {
      return 'Requested';
    }

    if (friendshipState.state === 'incoming_pending') {
      return 'Accept Request';
    }

    if (friendshipState.state === 'friends') {
      return 'Message';
    }

    return 'Add Friend';
  }, [friendshipState.state, isOwnProfile, resolvingFriendship]);

  const isPrimaryActionDisabled =
    (!isOwnProfile && resolvingFriendship) ||
    processingFriendAction ||
    (!isOwnProfile && friendshipState.state === 'outgoing_pending');

  const handlePrimaryAction = useCallback(async () => {
    if (isOwnProfile) {
      navigation.navigate('EditProfile');
      return;
    }

    if (!requestedUserId) {
      return;
    }

    if (friendshipState.state === 'friends') {
      navigation.navigate('Messenger', {participantUserId: requestedUserId});
      return;
    }

    if (friendshipState.state === 'outgoing_pending') {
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
        setMessage('Friend request accepted. You can message now.');
        return;
      }

      const request = await sendFriendRequest(requestedUserId);

      if (request.status === 'accepted') {
        setFriendshipState({state: 'friends'});
        setMessage('You are now friends.');
        return;
      }

      setFriendshipState({state: 'outgoing_pending', requestId: request.id});
      setMessage('Friend request sent.');
    } catch (error) {
      const fallbackMessage =
        error instanceof Error ? error.message : 'Unable to complete friend request action.';
      setFriendshipState(current => inferStateFromError(fallbackMessage, current));
      setMessage(fallbackMessage);
      await syncFriendshipState();
    } finally {
      setProcessingFriendAction(false);
    }
  }, [friendshipState, isOwnProfile, navigation, requestedUserId, syncFriendshipState]);

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar translucent backgroundColor="transparent" barStyle="light-content" />
      <LinearGradient
        colors={['rgba(13,13,15,0.16)', 'rgba(13,13,15,0.68)', 'rgba(13,13,15,0.94)']}
        style={styles.absoluteFill}
        pointerEvents="none"
      />

      <View style={[styles.headerContainer, {paddingTop: insets.top}]}>
        <BlurView
          style={styles.absoluteFill}
          blurType="dark"
          blurAmount={15}
          reducedTransparencyFallbackColor="#0D0D0F"
        />
        {isOwnProfile ? (
          <View style={styles.headerSpacer} />
        ) : (
          <TouchableOpacity style={styles.headerIconButton} activeOpacity={0.7} onPress={() => navigation.goBack()}>
            <BackIcon />
          </TouchableOpacity>
        )}
        <View style={styles.headerActions}>
          <TouchableOpacity
            style={styles.headerIconButton}
            activeOpacity={0.7}
            accessibilityLabel="Open settings"
            accessibilityRole="button"
            onPress={() => navigation.navigate('Settings')}>
            <SettingsIcon />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + HEADER.height + spacing.sm,
            paddingBottom: bottomPad,
          },
        ]}
        showsVerticalScrollIndicator={false}>
        <ProfileHero
          displayName={
            profile?.displayName ||
            (isOwnProfile ? user?.displayName || 'Authenticated User' : route.params?.username || 'Profile')
          }
          bio={profile?.bio || (isOwnProfile ? 'Beginner Guitarist' : '')}
          profileImage={profileImage}
          avatarLetter={avatarLetter}
          postsCount={stats.posts}
          friendsCount={stats.friends}
          savedCount={savedCount}
          isAvatarInteractive={isOwnProfile}
          isUploadingPhoto={uploadingPhoto}
          primaryActionLabel={primaryActionLabel}
          secondaryActionLabel="Share profile"
          isPrimaryActionDisabled={isPrimaryActionDisabled}
          isPrimaryActionLoading={processingFriendAction}
          onPressPrimaryAction={handlePrimaryAction}
          onPressSecondaryAction={() => setMessage('Share profile can be connected next.')}
          onPressAvatar={handlePickPhoto}
        />

        {message ? <ProfileMessageBanner message={message} onDismiss={() => setMessage(null)} /> : null}

        <View style={styles.sectionBlock}>
          <ProfileTabs activeTab={activeTab} onChangeTab={setActiveTab} />
          <ProfilePostGrid
            loading={loadingProfile}
            activeTab={activeTab}
            posts={gridPosts}
            onPressPost={(postId, tab) => handleOpenPosts(postId, tab)}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};
