import auth from '@react-native-firebase/auth';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {type NativeStackNavigationProp} from '@react-navigation/native-stack';
import {BlurView} from '@react-native-community/blur';
import LinearGradient from 'react-native-linear-gradient';
import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {
  ActivityIndicator,
  SafeAreaView,
  ScrollView,
  StatusBar,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {postsApi} from '../../api/postsApi';
import {ProfileHero} from '../../components/profile/ProfileHero';
import {SettingsIcon, SignOutIcon} from '../../components/profile/ProfileIcons';
import {ProfileMessageBanner} from '../../components/profile/ProfileMessageBanner';
import {ProfilePostGrid} from '../../components/profile/ProfilePostGrid';
import {type ProfileTabKey, ProfileTabs} from '../../components/profile/ProfileTabs';
import {type RootStackParamList} from '../../navigation/RootNavigator';
import {HEADER, NAV} from '../../global/constants';
import {type BackendUser} from '../../services/backendAuth';
import {launchImageLibrary} from '../../services/mediaPicker';
import {
  getCachedProfile,
  getMyProfile,
  setCachedProfile,
  uploadProfilePhoto,
} from '../../services/profile';
import {Colors, spacing} from '../../theme';
import {type Post} from '../../types';
import {profileScreenStyles as styles} from './ProfileScreen.style';

type ProfileScreenProps = {
  onSignOut: () => Promise<void>;
};

export const ProfileScreen: React.FC<ProfileScreenProps> = ({onSignOut}) => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList, 'Profile'>>();
  const insets = useSafeAreaInsets();
  const user = auth().currentUser;
  const initialProfile = getCachedProfile();
  const [activeTab, setActiveTab] = useState<ProfileTabKey>('grid');
  const [loadingProfile, setLoadingProfile] = useState(initialProfile ? false : true);
  const [signingOut, setSigningOut] = useState(false);
  const [refreshingProfile, setRefreshingProfile] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [profile, setProfile] = useState<BackendUser | null>(initialProfile);
  const [profilePosts, setProfilePosts] = useState<Post[]>([]);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!initialProfile) {
      return;
    }

    setProfile(currentProfile => currentProfile ?? initialProfile);
    setLoadingProfile(false);
  }, [initialProfile]);

  useFocusEffect(
    useCallback(() => {
      const cachedProfile = getCachedProfile();

      if (cachedProfile) {
        setProfile(cachedProfile);
      }
    }, []),
  );

  useEffect(() => {
    let cancelled = false;
    const hasInitialProfile = Boolean(initialProfile);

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
        const [nextProfile, nextPosts] = await Promise.all([
          getMyProfile(token),
          postsApi.getMyPosts(token),
        ]);

        if (cancelled) {
          return;
        }

        setProfile(nextProfile);
        setProfilePosts(nextPosts);
        setCachedProfile(nextProfile);
      } catch (error) {
        if (!cancelled && !hasInitialProfile) {
          setMessage(error instanceof Error ? error.message : 'Unable to load your profile.');
        }
      } finally {
        if (!cancelled) {
          setLoadingProfile(false);
          setRefreshingProfile(false);
        }
      }
    };

    loadProfile();

    return () => {
      cancelled = true;
    };
  }, [initialProfile, user]);

  const firstName = useMemo(() => {
    return (
      profile?.displayName?.split(' ').filter(Boolean)[0] ||
      user?.displayName?.split(' ').filter(Boolean)[0] ||
      profile?.email?.split('@')[0] ||
      user?.email?.split('@')[0] ||
      'Friend'
    );
  }, [profile?.displayName, profile?.email, user?.displayName, user?.email]);

  const avatarLetter = firstName.charAt(0).toUpperCase();
  const profileImage =
    profile?.profileImage || profile?.googlePhotoURL || profile?.photoURL || user?.photoURL || '';
  const stats = {
    posts: profilePosts.length,
    friends: profile?.profileStats?.friends || 0,
  };
  const savedCount = profile?.profileHighlights?.length || 0;
  const bottomPad = NAV.height + NAV.bottomOffset + insets.bottom + 18;
  const gridPosts = useMemo(
    () =>
      profilePosts
        .filter(post => post.mediaType === 'image' || post.mediaType === 'video')
        .map(post => ({
          id: post.id,
          image: post.thumbnailUrl || post.imageUrl || post.mediaUrl || '',
          mediaUrl: post.mediaUrl,
          mediaType: post.mediaType,
          thumbnailUrl: post.thumbnailUrl,
        })),
    [profilePosts],
  );

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await onSignOut();
    } finally {
      setSigningOut(false);
    }
  };

  const handlePickPhoto = async () => {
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
        <View />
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
            onPress={handleSignOut}
            disabled={signingOut}>
            {signingOut ? (
              <ActivityIndicator color={Colors.text.primary} size="small" />
            ) : (
              <SignOutIcon />
            )}
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.headerIconButton}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Open settings"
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
          displayName={profile?.displayName || user?.displayName || 'Authenticated User'}
          bio={profile?.bio || 'Beginner Guitarist'}
          profileImage={profileImage}
          avatarLetter={avatarLetter}
          postsCount={stats.posts}
          friendsCount={stats.friends}
          savedCount={savedCount}
          isUploadingPhoto={uploadingPhoto}
          onToggleEditor={() => navigation.navigate('EditProfile')}
          onShareProfile={() => setMessage('Share profile can be connected next.')}
          onAddFriend={() => setMessage('Friend requests can be connected next.')}
          onPressAvatar={handlePickPhoto}
        />

        {message ? (
          <ProfileMessageBanner message={message} onDismiss={() => setMessage(null)} />
        ) : null}

        <View style={styles.sectionBlock}>
          <ProfileTabs activeTab={activeTab} onChangeTab={setActiveTab} />
          <ProfilePostGrid
            loading={loadingProfile}
            activeTab={activeTab}
            posts={gridPosts}
            onPressPost={(postId, tab) =>
              navigation.navigate('Posts', {
                initialPostId: postId,
                filter: tab === 'videos' ? 'videos' : 'all',
              })
            }
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};
