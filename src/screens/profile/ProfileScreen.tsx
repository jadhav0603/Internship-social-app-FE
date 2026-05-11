import auth from '@react-native-firebase/auth';
import {useFocusEffect, useNavigation, useRoute, type RouteProp} from '@react-navigation/native';
import {type NativeStackNavigationProp} from '@react-navigation/native-stack';
import {BlurView} from '@react-native-community/blur';
import LinearGradient from 'react-native-linear-gradient';
import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {SafeAreaView, ScrollView, StatusBar, TouchableOpacity, View} from 'react-native';
import {
  ActivityIndicator,
  Alert,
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
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Svg, {Path} from 'react-native-svg';
import {postsApi} from '../../api/postsApi';
import {ProfileHero} from '../../components/profile/ProfileHero';
import {SettingsIcon, SignOutIcon} from '../../components/profile/ProfileIcons';
import {ProfileMessageBanner} from '../../components/profile/ProfileMessageBanner';
import {ProfilePostGrid} from '../../components/profile/ProfilePostGrid';
import {type ProfileTabKey, ProfileTabs} from '../../components/profile/ProfileTabs';
import {HEADER, NAV} from '../../global/constants';
import {type RootStackParamList} from '../../navigation/RootNavigator';
import {type BackendUser} from '../../services/backendAuth';
import {
  resolveFriendshipState,
  respondToFriendRequest,
  sendFriendRequest,
  type FriendshipState,
} from '../../services/friends';
import {launchImageLibrary} from '../../services/mediaPicker';
import {launchCamera, launchImageLibrary} from '../../services/mediaPicker';
import {
  getCachedProfile,
  getMyProfile,
  getUserProfile,
  setCachedProfile,
  updateMyProfile,
  uploadCoverPhoto,
  uploadProfilePhoto,
} from '../../services/profile';
import {Colors, spacing} from '../../theme';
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
type ProfileScreenProps = {
  onSignOut: () => Promise<void>;
};

type ProfileRouteProp = RouteProp<RootStackParamList, 'UserProfile'>;


const BackIcon = () => (
  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
    <Path
      d="M15 18l-6-6 6-6"
      stroke={Colors.text.primary}
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const DEFAULT_PROFILE_BIO = "Hey there, I'm using SocialApp";

const requestCameraPermission = async () => {
  if (Platform.OS !== 'android') {
    return true;
  }

  const alreadyGranted = await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.CAMERA);
  if (alreadyGranted) {
    return true;
  }

  const result = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CAMERA);
  return result === PermissionsAndroid.RESULTS.GRANTED;
};

export const ProfileScreen: React.FC<ProfileScreenProps> = ({onSignOut}) => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList, 'Profile'>>();
  const route = useRoute<ProfileRouteProp>();
  const insets = useSafeAreaInsets();
  const user = auth().currentUser;
  const profileParams = (route.params ?? undefined) as RootStackParamList['UserProfile'];
  const profileIdentifier = profileParams?.firebaseUid || profileParams?.userId || '';
  const isOwnProfile = Boolean(
    !profileIdentifier || (profileParams?.firebaseUid && profileParams.firebaseUid === user?.uid),
  );
  const initialProfile = isOwnProfile ? getCachedProfile() : null;
  const [activeTab, setActiveTab] = useState<ProfileTabKey>('posts');
  const [loadingProfile, setLoadingProfile] = useState(initialProfile ? false : true);
  const [refreshingProfile, setRefreshingProfile] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [profile, setProfile] = useState<BackendUser | null>(initialProfile);
  const [profilePosts, setProfilePosts] = useState<Post[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [friendshipState, setFriendshipState] = useState<FriendshipState>({state: 'not_friends'});
  const [resolvingFriendship, setResolvingFriendship] = useState(false);
  const [processingFriendAction, setProcessingFriendAction] = useState(false);

  useEffect(() => {
    if (!isOwnProfile || !initialProfile) {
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
    const hasInitialProfile = Boolean(initialProfile && isOwnProfile);

    const loadProfile = async () => {
      if (!user) {
        setMessage('No authenticated user found.');
        setLoadingProfile(false);
        return;
      }

      if (hasInitialProfile) {
        setRefreshingProfile(true);
      } else {
        setLoadingProfile(true);
      }

      try {
        const token = await user.getIdToken();

        if (isOwnProfile) {
          const [nextProfile, nextPosts] = await Promise.all([getMyProfile(token), postsApi.getMyPosts(token)]);
        const [nextProfile, nextPosts] = isOwnProfile
          ? await Promise.all([getMyProfile(token), postsApi.getMyPosts(token)])
          : await Promise.all([
              getUserProfile(token, profileIdentifier),
              postsApi.getUserPosts(token, profileIdentifier),
            ]);

          if (cancelled) {
            return;
          }

        setProfile(nextProfile);
        setProfilePosts(nextPosts);

        if (isOwnProfile) {
          setCachedProfile(nextProfile);
        }
      } catch (error) {
        if (!cancelled) {
          setProfile(null);
          setProfilePosts([]);
          if (!hasInitialProfile) {
            setMessage(error instanceof Error ? error.message : 'Unable to load profile.');
          }
        }
      } finally {
        if (!cancelled) {
          setLoadingProfile(false);
          setRefreshingProfile(false);
        }
      }
    };

    loadProfile().catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [initialProfile, isOwnProfile, profileIdentifier, user]);

  const firstName = useMemo(() => {
    return (
      profile?.displayName?.split(' ').filter(Boolean)[0] ||
      profile?.email?.split('@')[0] ||
      (isOwnProfile ? user?.displayName?.split(' ').filter(Boolean)[0] : '') ||
      (isOwnProfile ? user?.email?.split('@')[0] : '') ||
      profileParams?.username ||
      'Friend'
    );
  }, [isOwnProfile, profile?.displayName, profile?.email, route.params?.username, user?.displayName, user?.email]);
  }, [
    isOwnProfile,
    profile?.displayName,
    profile?.email,
    profileParams?.username,
    user?.displayName,
    user?.email,
  ]);

  const avatarLetter = firstName.charAt(0).toUpperCase();
  const profileImage =
    profile?.profileImage || profile?.googlePhotoURL || profile?.photoURL || user?.photoURL || '';
  const coverImage = profile?.coverImg || '';
  const profileHeaderTitle =
    profile?.username || profile?.displayName || profileParams?.displayName || 'Profile';
  const stats = {
    posts: isOwnProfile ? profilePosts.length : profile?.profileStats?.posts || profile?.profilePosts?.length || 0,
    posts: profile?.profileStats?.posts || profilePosts.length,
    friends: profile?.profileStats?.friends || 0,
  };
  const savedCount = profile?.profileHighlights?.length || 0;
  const bottomPad = NAV.height + NAV.bottomOffset + insets.bottom + 18;
  const gridPosts = useMemo(
    () =>
      profilePosts.map(post => ({
        id: post.id,
        image: post.thumbnailUrl || post.imageUrl || post.mediaUrl || '',
        caption: post.caption,
        mediaUrl: post.mediaUrl,
        mediaType: post.mediaType,
        postType:
          post.postType ||
          (post.mediaType === 'video' ? 'video' : post.mediaType === 'image' ? 'image' : 'text'),
        thumbnailUrl: post.thumbnailUrl,
        textStyle: post.textStyle,
      })),
    [profilePosts],
  );

  const handleSignOut = useCallback(async () => {
    setSigningOut(true);
    try {
      if (onSignOut) {
        await onSignOut();
      } else {
        await auth().signOut();
      }
    } finally {
      setSigningOut(false);
    }
  }, [onSignOut]);

  const handlePickPhoto = useCallback(async (target: 'avatar' | 'cover', source: 'camera' | 'gallery') => {
    if (!user || !isOwnProfile) {
      setMessage('No authenticated user found.');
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
        setMessage(target === 'cover' ? 'Unable to select a cover image.' : 'Unable to select profile picture.');
        return;
      }

      if (target === 'cover') {
        setUploadingCover(true);
      } else {
        setUploadingPhoto(true);
      }
      setMessage(null);

      const token = await user.getIdToken();
      const nextImageUrl = await (target === 'cover' ? uploadCoverPhoto : uploadProfilePhoto)(token, {
        uri: asset.uri,
        type: asset.type || 'image/jpeg',
        name: asset.fileName || `${target}-${Date.now()}.jpg`,
      });
      const updatedProfile = await updateMyProfile(
        token,
        target === 'cover' ? {coverImg: nextImageUrl} : {profileImage: nextImageUrl},
      );

      setProfile(updatedProfile);
      setCachedProfile(updatedProfile);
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
  }, [isOwnProfile, user]);

  const promptForImageSource = useCallback((target: 'avatar' | 'cover') => {
    if (!isOwnProfile) {
      return;
    }

    Alert.alert(
      target === 'cover' ? 'Update cover image' : 'Update profile picture',
      'Choose how you want to add the image.',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Gallery',
          onPress: () => void handlePickPhoto(target, 'gallery'),
        },
        {
          text: 'Camera',
          onPress: () => void handlePickPhoto(target, 'camera'),
        },
      ],
    );
  }, [handlePickPhoto, isOwnProfile]);

  const handleMessageUser = useCallback(() => {
    if (!profile?.id) {
      setMessage('Unable to open messages for this profile right now.');
      return;
    }

    navigation.navigate('Messenger', {
      participantUserId: profile.id,
      participantDisplayName: profile.displayName || profile.username || 'User',
    });
  }, [navigation, profile?.displayName, profile?.id, profile?.username]);

  if ((loadingProfile || refreshingProfile) && !profile) {
    return (
      <SafeAreaView style={styles.screen}>
        <StatusBar translucent backgroundColor="transparent" barStyle="light-content" />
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
            <Pressable style={styles.headerIconButton} onPress={() => navigation.goBack()}>
              <BackIcon />
            </Pressable>
          )}
          <Text style={styles.headerTitle}>{isOwnProfile ? '' : profileHeaderTitle}</Text>
          <View style={styles.headerSpacer} />
        </View>
        <View style={styles.stateWrap}>
          <ActivityIndicator color={Colors.accent.purple} size="large" />
          <Text style={styles.stateText}>
            {isOwnProfile ? 'Loading your profile' : 'Loading profile'}
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!loadingProfile && !refreshingProfile && !profile) {
    return (
      <SafeAreaView style={styles.screen}>
        <StatusBar translucent backgroundColor="transparent" barStyle="light-content" />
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
            <Pressable style={styles.headerIconButton} onPress={() => navigation.goBack()}>
              <BackIcon />
            </Pressable>
          )}
          <Text style={styles.headerTitle}>{isOwnProfile ? '' : profileHeaderTitle}</Text>
          <View style={styles.headerSpacer} />
        </View>
        <View style={styles.stateWrap}>
          <Text style={styles.stateTitle}>Profile unavailable</Text>
          <Text style={styles.stateText}>{message || 'Unable to load this profile right now.'}</Text>
        </View>
      </SafeAreaView>
    );
  }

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
          <Pressable style={styles.headerIconButton} onPress={() => navigation.goBack()}>
            <BackIcon />
          </Pressable>
        )}
        <Text style={styles.headerTitle}>{isOwnProfile ? '' : profileHeaderTitle}</Text>
        {isOwnProfile ? (
          <View style={styles.headerActions}>
            <TouchableOpacity
              style={styles.headerIconButton}
              activeOpacity={0.7}
              accessibilityLabel="Open settings"
              accessibilityRole="button"
              onPress={() => navigation.navigate('Settings')}>
              <SettingsIcon />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.headerIconButton, signingOut ? styles.buttonDisabled : null]}
              activeOpacity={0.7}
              onPress={() => void handleSignOut()}
              disabled={signingOut}>
              {signingOut ? (
                <ActivityIndicator color={Colors.text.primary} size="small" />
              ) : (
                <SignOutIcon />
              )}
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.headerSpacer} />
        )}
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
          displayName={profile?.displayName || user?.displayName || 'Authenticated User'}
          profileMeta={profile?.username || profile?.email || 'Creator profile'}
          bio={profile?.bio?.trim() || DEFAULT_PROFILE_BIO}
          profileImage={profileImage}
          coverImage={coverImage}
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
          isUploadingCover={uploadingCover}
          primaryActionLabel={isOwnProfile ? 'Edit profile' : 'Follow'}
          secondaryActionLabel={isOwnProfile ? 'Share profile' : 'Message'}
          showTertiaryAction={isOwnProfile}
          canEditProfilePhoto={isOwnProfile}
          canEditCoverImage={isOwnProfile}
          onPrimaryAction={
            isOwnProfile
              ? () => navigation.navigate('EditProfile')
              : () => setMessage('Follow feature can be connected next.')
          }
          onSecondaryAction={
            isOwnProfile
              ? () => setMessage('Share profile can be connected next.')
              : handleMessageUser
          }
          onTertiaryAction={() => setMessage('Friend requests can be connected next.')}
          onPressAvatar={isOwnProfile ? () => promptForImageSource('avatar') : undefined}
          onPressHero={isOwnProfile ? () => promptForImageSource('cover') : undefined}
        />

        {message ? <ProfileMessageBanner message={message} onDismiss={() => setMessage(null)} /> : null}

        <View style={styles.sectionBlock}>
          <ProfileTabs activeTab={activeTab} onChangeTab={setActiveTab} />
          <ProfilePostGrid
            loading={loadingProfile}
            activeTab={activeTab}
            posts={gridPosts}
            onPressPost={(postId, tab) =>
              navigation.navigate('Posts', {
                initialPostId: postId,
                filter: tab === 'videos' ? 'videos' : tab === 'images' ? 'images' : 'all',
                userId: isOwnProfile ? undefined : profile?.id,
                firebaseUid: isOwnProfile ? undefined : profile?.firebaseUid,
                displayName: profile?.displayName,
              })
            }
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};
