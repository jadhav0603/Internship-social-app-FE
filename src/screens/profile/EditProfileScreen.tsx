import auth from '@react-native-firebase/auth';
import {useNavigation} from '@react-navigation/native';
import {type NativeStackNavigationProp} from '@react-navigation/native-stack';
import LinearGradient from 'react-native-linear-gradient';
import React, {useMemo, useState} from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {EditProfileActions} from '../../components/profile/EditProfileActions/EditProfileActions';
import {EditProfileForm} from '../../components/profile/EditProfileForm/EditProfileForm';
import {EditProfileHeader} from '../../components/profile/EditProfileHeader/EditProfileHeader';
import {type RootStackParamList} from '../../navigation/RootNavigator';
import {cleanupCroppedImage} from '../../services/imageCropper';
import {createImageCropRequest} from '../../services/imageCropRequests';
import {launchImageLibrary} from '../../services/mediaPicker';
import {
  getCachedProfile,
  setCachedProfile,
  updateMyProfile,
  uploadProfilePhoto,
} from '../../services/profile';
import {spacing} from '../../theme';
import {editProfileScreenStyles as styles} from './EditProfileScreen.style';

type EditProfileNavigationProp = NativeStackNavigationProp<RootStackParamList, 'EditProfile'>;

export const EditProfileScreen: React.FC = () => {
  const navigation = useNavigation<EditProfileNavigationProp>();
  const insets = useSafeAreaInsets();
  const user = auth().currentUser;
  const cachedProfile = getCachedProfile();

  const initialDisplayName = cachedProfile?.displayName || user?.displayName || '';
  const initialBio = cachedProfile?.bio || 'Beginner Guitarist';
  const initialProfileImage =
    cachedProfile?.photoURL || cachedProfile?.googlePhotoURL || user?.photoURL || '';

  const [displayName, setDisplayName] = useState(initialDisplayName);
  const [bio, setBio] = useState(initialBio);
  const [profileImage, setProfileImage] = useState(initialProfileImage);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const trimmedDisplayName = displayName.trim();
  const trimmedBio = bio.trim();
  const trimmedProfileImage = profileImage.trim();
  const avatarLetter = trimmedDisplayName.charAt(0).toUpperCase() || 'U';

  const hasChanges = useMemo(() => {
    return (
      trimmedDisplayName !== initialDisplayName.trim() ||
      trimmedBio !== initialBio.trim() ||
      trimmedProfileImage !== initialProfileImage.trim()
    );
  }, [initialBio, initialDisplayName, initialProfileImage, trimmedBio, trimmedDisplayName, trimmedProfileImage]);

  const saveDisabled = saving || uploadingPhoto || !hasChanges;

  const handlePickPhoto = async () => {
    if (uploadingPhoto) {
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

      const {requestId, result} = createImageCropRequest({
        asset: {
          uri: asset.uri,
          type: asset.type || 'image/jpeg',
          name: asset.fileName || `profile-${Date.now()}.jpg`,
        },
        target: 'avatar',
      });

      navigation.navigate('CropImage', {requestId});

      const croppedAsset = await result;

      if (!croppedAsset?.uri) {
        return;
      }

      const previousProfileImage = profileImage;

      setUploadingPhoto(true);
      setMessage(null);
      setProfileImage(croppedAsset.uri);

      try {
        const token = await user.getIdToken();
        const nextPhotoUrl = await uploadProfilePhoto(token, {
          uri: croppedAsset.uri,
          type: croppedAsset.type,
          name: croppedAsset.name,
        });

        setProfileImage(nextPhotoUrl);
      } catch (error) {
        setProfileImage(previousProfileImage);
        throw error;
      } finally {
        await cleanupCroppedImage(croppedAsset.cleanupUri);
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to upload profile picture.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSave = async () => {
    if (!user) {
      setMessage('No authenticated user found.');
      return;
    }

    if (!trimmedDisplayName) {
      setMessage('Display name is required.');
      return;
    }

    setSaving(true);
    setMessage(null);

    try {
      const token = await user.getIdToken();
      const updatedProfile = await updateMyProfile(token, {
        displayName: trimmedDisplayName,
        bio: trimmedBio,
        photoURL: trimmedProfileImage,
      });

      setCachedProfile(updatedProfile);
      navigation.goBack();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to update your profile.');
    } finally {
      setSaving(false);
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

      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <EditProfileHeader topInset={insets.top} onBack={() => navigation.goBack()} />

        <ScrollView
          contentContainerStyle={[
            styles.content,
            {
              paddingTop: spacing.xl,
              paddingBottom: insets.bottom + spacing.xl,
            },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <EditProfileForm
            photoURL={profileImage}
            avatarLetter={avatarLetter}
            bioCharacterCount={bio.length}
            isUploadingPhoto={uploadingPhoto}
            displayName={displayName}
            bio={bio}
            onPressPhoto={handlePickPhoto}
            onChangeDisplayName={value => {
              setDisplayName(value);
              if (message) {
                setMessage(null);
              }
            }}
            onChangeBio={value => {
              setBio(value.slice(0, 150));
              if (message) {
                setMessage(null);
              }
            }}
          />
          <EditProfileActions
            saving={saving}
            disabled={saveDisabled}
            message={message}
            onSave={handleSave}
            onDismissMessage={() => setMessage(null)}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};
