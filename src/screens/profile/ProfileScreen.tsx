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
import {BottomNavBar} from '../../components/navigation/BottomNavBar';
import {DynamicBackground} from '../../components/feed/DynamicBackground';
import {ProfileHero} from '../../components/profile/ProfileHero';
import {SignOutIcon} from '../../components/profile/ProfileIcons';
import {ProfileMessageBanner} from '../../components/profile/ProfileMessageBanner';
import {ProfilePostGrid} from '../../components/profile/ProfilePostGrid';
import {type ProfileTabKey, ProfileTabs} from '../../components/profile/ProfileTabs';
import {type RootStackParamList} from '../../navigation/RootNavigator';
import {HEADER, NAV} from '../../global/constants';
import {type BackendUser} from '../../services/backendAuth';
import {
  getCachedProfile,
  getMyProfile,
  setCachedProfile,
  updateMyProfile,
} from '../../services/profile';
import {Colors, spacing} from '../../theme';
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
  const [profile, setProfile] = useState<BackendUser | null>(initialProfile);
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
        const nextProfile = await getMyProfile(token);

        if (cancelled) {
          return;
        }

        setProfile(nextProfile);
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
  const stats = profile?.profileStats || {posts: 0, friends: 0};
  const posts = profile?.profilePosts || [];
  const savedCount = profile?.profileHighlights?.length || 0;
  const bottomPad = NAV.height + NAV.bottomOffset + insets.bottom + 18;

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await onSignOut();
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <SafeAreaView style={styles.screen}>
      <DynamicBackground />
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
        <Text style={styles.headerTitle}>Profile</Text>
        <View style={styles.headerActions}>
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
          showEditor={false}
          onToggleEditor={() => navigation.navigate('EditProfile')}
          onShareProfile={() => setMessage('Share profile can be connected next.')}
          onAddFriend={() => setMessage('Friend requests can be connected next.')}
        />

        {message ? (
          <ProfileMessageBanner message={message} onDismiss={() => setMessage(null)} />
        ) : null}

        <View style={styles.sectionBlock}>
          <View style={styles.sectionHeader}>
            {refreshingProfile ? <Text style={styles.refreshText}>Refreshing...</Text> : null}
          </View>
          <ProfileTabs activeTab={activeTab} onChangeTab={setActiveTab} />
          <ProfilePostGrid loading={loadingProfile} activeTab={activeTab} posts={posts} />
        </View>
      </ScrollView>

      <BottomNavBar />
    </SafeAreaView>
  );
};
