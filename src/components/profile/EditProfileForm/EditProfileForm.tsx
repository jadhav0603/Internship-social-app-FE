import LinearGradient from 'react-native-linear-gradient';
import React from 'react';
import {Image, Pressable, Text, View} from 'react-native';
import {EditProfileInput} from '../EditProfileInput/EditProfileInput';
import {editProfileFormStyles as styles} from './EditProfileForm.style';
import {profileHeroStyles as heroStyles} from '../ProfileHero.style';
import {Colors} from '../../../theme';

type EditProfileFormProps = {
  photoURL: string;
  avatarLetter: string;
  bioCharacterCount: number;
  isUploadingPhoto: boolean;
  displayName: string;
  bio: string;
  onPressPhoto: () => void;
  onChangeDisplayName: (value: string) => void;
  onChangeBio: (value: string) => void;
};

export const EditProfileForm: React.FC<EditProfileFormProps> = ({
  photoURL,
  avatarLetter,
  bioCharacterCount,
  isUploadingPhoto,
  displayName,
  bio,
  onPressPhoto,
  onChangeDisplayName,
  onChangeBio,
}) => {
  return (
    <View style={styles.container}>
      <Pressable style={styles.avatarButton} onPress={onPressPhoto} disabled={isUploadingPhoto}>
        <View style={heroStyles.avatarShell}>
          <LinearGradient
            colors={[Colors.accent.purple, Colors.accent.pink, Colors.accent.teal]}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 1}}
            style={heroStyles.avatarGradient}>
            {photoURL ? (
              <Image source={{uri: photoURL}} style={heroStyles.avatarImage} />
            ) : (
              <View style={heroStyles.avatarFallback}>
                <Text style={heroStyles.avatarFallbackText}>{avatarLetter}</Text>
              </View>
            )}
          </LinearGradient>
        </View>
        <Text style={styles.avatarHint}>
          {isUploadingPhoto ? 'Uploading photo...' : 'Edit picture or avatar'}
        </Text>
      </Pressable>

      <View style={styles.formFields}>
        <EditProfileInput
          label="Display name"
          value={displayName}
          onChangeText={onChangeDisplayName}
          placeholder="Enter display name"
        />
        <EditProfileInput
          label="Bio"
          value={bio}
          onChangeText={onChangeBio}
          placeholder="Tell people about yourself"
          multiline
          maxLength={150}
          helperText={`${bioCharacterCount}/150`}
        />
      </View>
    </View>
  );
};
