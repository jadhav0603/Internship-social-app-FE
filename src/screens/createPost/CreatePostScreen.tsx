import React, {useMemo, useRef, useState} from 'react';
import auth from '@react-native-firebase/auth';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  PermissionsAndroid,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import LinearGradient from 'react-native-linear-gradient';
import {
  Asset,
  CameraOptions,
  ImageLibraryOptions,
  launchCamera,
  launchImageLibrary,
} from '../../services/mediaPicker';
import {RootStackParamList} from '../../navigation/RootNavigator';
import {Colors} from '../../theme/colors';
import {useFeedStore} from '../../store/feedStore';
import {CreatePostMediaPayload, LocalMediaDraft, MediaResourceType} from '../../types';
import {createPost, uploadMedia} from '../../services/createPost';

const DEFAULT_IMAGE_TYPE = 'image/jpeg';
const DEFAULT_VIDEO_TYPE = 'video/mp4';
type CreatePostType = MediaResourceType | 'text';
type AndroidPermission =
  (typeof PermissionsAndroid.PERMISSIONS)[keyof typeof PermissionsAndroid.PERMISSIONS];

const requestAndroidPermission = async (permission?: AndroidPermission | null) => {
  if (Platform.OS !== 'android' || !permission) {
    return true;
  }

  const alreadyGranted = await PermissionsAndroid.check(permission);
  if (alreadyGranted) {
    return true;
  }

  const result = await PermissionsAndroid.request(permission);
  return result === PermissionsAndroid.RESULTS.GRANTED;
};

const getDefaultMediaDraft = (resourceType: MediaResourceType): LocalMediaDraft => ({
  uri: '',
  name: '',
  type: resourceType === 'video' ? DEFAULT_VIDEO_TYPE : DEFAULT_IMAGE_TYPE,
  width: undefined,
  height: undefined,
  duration: undefined,
  size: undefined,
});

const buildFallbackFileName = (resourceType: MediaResourceType, type?: string) => {
  const extensionFromType = type?.split('/')[1]?.trim();
  const fallbackExtension = resourceType === 'video' ? 'mp4' : 'jpg';
  const extension = extensionFromType || fallbackExtension;
  return `post-${Date.now()}.${extension}`;
};

const mapAssetToDraft = (asset: Asset, resourceType: MediaResourceType): LocalMediaDraft => {
  const type =
    asset.type ||
    (resourceType === 'video' ? DEFAULT_VIDEO_TYPE : DEFAULT_IMAGE_TYPE);

  return {
    uri: asset.uri || '',
    name: asset.fileName || buildFallbackFileName(resourceType, type),
    type,
    width: asset.width,
    height: asset.height,
    duration: asset.duration,
    size: asset.fileSize,
  };
};

export const CreatePostScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const {prependPost} = useFeedStore();
  const currentUser = auth().currentUser;
  const fallbackName = currentUser?.displayName?.trim() || currentUser?.email?.split('@')[0] || 'Creator';
  const fallbackAvatar = currentUser?.photoURL || `https://i.pravatar.cc/150?u=${currentUser?.uid || 'creator'}`;

  const [resourceType, setResourceType] = useState<CreatePostType>('image');
  const [caption, setCaption] = useState('');
  const [location, setLocation] = useState('');
  const [media, setMedia] = useState<LocalMediaDraft>(getDefaultMediaDraft('image'));
  const [uploadedMedia, setUploadedMedia] = useState<{
    media: CreatePostMediaPayload;
    mediaUrl: string;
    mediaType: MediaResourceType;
  } | null>(null);
  const [error, setError] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const uploadRequestRef = useRef(0);

  const charCount = caption.trim().length;
  const isTextOnlyPost = resourceType === 'text';
  const canSubmit = useMemo(() => {
    if (isTextOnlyPost) {
      return charCount > 0 && !isSubmitting;
    }

    return Boolean(uploadedMedia && media.uri.trim()) && !isUploading && !isSubmitting;
  }, [charCount, isSubmitting, isTextOnlyPost, isUploading, media.uri, uploadedMedia]);

  const mediaPickerOptions = useMemo<CameraOptions & ImageLibraryOptions>(() => ({
    mediaType: resourceType === 'video' ? 'video' : 'photo',
    selectionLimit: 1,
    quality: 0.9,
    videoQuality: 'high',
    presentationStyle: 'fullScreen',
    includeExtra: false,
  }), [resourceType]);

  const uploadPickedMedia = async (nextMedia: LocalMediaDraft) => {
    const requestId = uploadRequestRef.current + 1;
    uploadRequestRef.current = requestId;
    setUploadedMedia(null);
    setIsUploading(true);

    try {
      const nextUploadedMedia = await uploadMedia(nextMedia);

      if (uploadRequestRef.current !== requestId) {
        return;
      }

      setUploadedMedia({
        media: {
          resourceType: nextUploadedMedia.resourceType,
          secureUrl: nextUploadedMedia.secureUrl,
          publicId: nextUploadedMedia.publicId,
          thumbnailUrl: nextUploadedMedia.thumbnailUrl,
          format: nextUploadedMedia.format,
          width: nextUploadedMedia.width,
          height: nextUploadedMedia.height,
          duration: nextUploadedMedia.duration,
          bytes: nextUploadedMedia.bytes,
        },
        mediaUrl: nextUploadedMedia.mediaUrl,
        mediaType: nextUploadedMedia.mediaType,
      });
      setError('');
    } catch (nextError) {
      if (uploadRequestRef.current !== requestId) {
        return;
      }

      setUploadedMedia(null);
      setError(nextError instanceof Error ? nextError.message : 'Unable to upload media.');
    } finally {
      if (uploadRequestRef.current === requestId) {
        setIsUploading(false);
      }
    }
  };

  const applyPickedAsset = async (asset?: Asset) => {
    if (!asset?.uri) {
      setError('The selected media did not include a usable file URI.');
      return;
    }

    const nextResourceType: MediaResourceType =
      resourceType === 'text' ? 'image' : resourceType;
    const nextMedia = mapAssetToDraft(asset, nextResourceType);
    setMedia(nextMedia);
    setError('');
    await uploadPickedMedia(nextMedia);
  };

  const handlePickerResponse = async (
    response: Awaited<ReturnType<typeof launchCamera>> | Awaited<ReturnType<typeof launchImageLibrary>>,
  ) => {
    if (response.didCancel) {
      return;
    }

    if (response.errorCode) {
      const message = response.errorMessage || 'Unable to access media picker.';
      setError(message);

      if (response.errorCode === 'permission') {
        Alert.alert('Permission needed', message);
      }
      return;
    }

    await applyPickedAsset(response.assets?.[0]);
  };

  const handleChangeType = (nextType: CreatePostType) => {
    uploadRequestRef.current += 1;
    setResourceType(nextType);
    setMedia(getDefaultMediaDraft(nextType === 'text' ? 'image' : nextType));
    setUploadedMedia(null);
    setError('');
    setIsUploading(false);
  };

  const ensureCameraPermissions = async () => {
    if (Platform.OS !== 'android') {
      return true;
    }

    const requiredPermissions = [PermissionsAndroid.PERMISSIONS.CAMERA];

    if (resourceType === 'video') {
      requiredPermissions.push(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO);
    }

    for (const permission of requiredPermissions) {
      const granted = await requestAndroidPermission(permission);
      if (!granted) {
        setError('Camera permission is required to capture media.');
        Alert.alert('Permission needed', 'Allow camera access to capture media.');
        return false;
      }
    }

    return true;
  };

  const handleOpenCamera = async () => {
    if (isTextOnlyPost) {
      return;
    }

    setError('');
    const permissionGranted = await ensureCameraPermissions();
    if (!permissionGranted) {
      return;
    }

    const response = await launchCamera(mediaPickerOptions);
    await handlePickerResponse(response);
  };

  const handleOpenGallery = async () => {
    if (isTextOnlyPost) {
      return;
    }

    setError('');
    const response = await launchImageLibrary(mediaPickerOptions);
    await handlePickerResponse(response);
  };

  const handleCreatePost = async () => {
    const trimmedCaption = caption.trim();

    if (isTextOnlyPost) {
      if (!trimmedCaption) {
        setError('Write something before posting your text update.');
        return;
      }

      setError('');
      setIsSubmitting(true);

      try {
        const createdPost = await createPost({
          caption: trimmedCaption,
          location: location.trim(),
          privacy: 'public',
        });

        prependPost(createdPost);
        navigation.goBack();
      } catch (nextError) {
        setError(nextError instanceof Error ? nextError.message : 'Unable to create post.');
      } finally {
        setIsSubmitting(false);
      }

      return;
    }

    if (!canSubmit) {
      setError(
        isUploading
          ? 'Please wait for the selected media to finish uploading.'
          : 'Choose one image or video before posting.',
      );
      return;
    }

    if (!uploadedMedia) {
      setError('The selected media is not ready yet. Please try again in a moment.');
      return;
    }

    setError('');
    setIsSubmitting(true);

    try {
      const createdPost = await createPost({
        caption: trimmedCaption,
        location: location.trim(),
        media: uploadedMedia.media,
        mediaUrl: uploadedMedia.mediaUrl,
        mediaType: uploadedMedia.mediaType,
        privacy: 'public',
      });

      prependPost(createdPost);
      navigation.goBack();
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : 'Unable to create post.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View style={styles.overlay}>
      <Pressable style={StyleSheet.absoluteFill} onPress={() => navigation.goBack()} />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardWrap}>
        <View style={styles.sheet}>
          <View style={styles.handle} />

          <View style={styles.header}>
            <View style={styles.authorRow}>
              <Image source={{uri: fallbackAvatar}} style={styles.avatar} />
              <View>
                <Text style={styles.eyebrow}>Create Post</Text>
                <Text style={styles.authorName}>{fallbackName}</Text>
              </View>
            </View>
            <Pressable hitSlop={10} onPress={() => navigation.goBack()}>
              <Text style={styles.closeText}>Close</Text>
            </Pressable>
          </View>

          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}>
            <View style={styles.segmentWrap}>
              {(['image', 'video', 'text'] as CreatePostType[]).map((type) => {
                const active = resourceType === type;
                return (
                  <Pressable
                    key={type}
                    style={[styles.segmentButton, active && styles.segmentButtonActive]}
                    onPress={() => handleChangeType(type)}>
                    <Text style={[styles.segmentLabel, active && styles.segmentLabelActive]}>
                      {type === 'image' ? 'Image' : type === 'video' ? 'Video' : 'Text'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {isTextOnlyPost ? (
              <View style={styles.previewCard}>
                <LinearGradient
                  colors={['rgba(123,97,255,0.24)', 'rgba(78,205,196,0.16)']}
                  style={[styles.previewPlaceholder, styles.textPreviewPlaceholder]}>
                  <Text style={styles.previewTitle}>Text post</Text>
                  <Text style={styles.previewMeta}>
                    Share a quick thought without adding any image or video.
                  </Text>
                </LinearGradient>
              </View>
            ) : (
              <>
                <View style={styles.previewCard}>
                  {resourceType === 'image' && media.uri.trim() ? (
                    <Image source={{uri: media.uri.trim()}} style={styles.previewImage} resizeMode="cover" />
                  ) : (
                    <LinearGradient
                      colors={['rgba(123,97,255,0.24)', 'rgba(78,205,196,0.16)']}
                      style={styles.previewPlaceholder}>
                      <Text style={styles.previewTitle}>
                        {resourceType === 'video' ? 'Video ready for upload' : 'Image preview'}
                      </Text>
                      <Text style={styles.previewMeta}>
                        {media.name.trim() || 'Add media details below to prepare the upload'}
                      </Text>
                    </LinearGradient>
                  )}
                </View>

                <Text style={styles.helperText}>
                  Pick one {resourceType} from the camera or gallery. It uploads through your backend right after
                  selection, and the post record is created when you submit.
                </Text>

                <View style={styles.pickerActions}>
                  <Pressable style={styles.pickerButton} onPress={handleOpenCamera}>
                    <Text style={styles.pickerButtonText}>Open Camera</Text>
                  </Pressable>
                  <Pressable style={styles.pickerButton} onPress={handleOpenGallery}>
                    <Text style={styles.pickerButtonText}>Open Gallery</Text>
                  </Pressable>
                </View>

                {isUploading ? (
                  <Text style={styles.helperText}>Uploading media...</Text>
                ) : uploadedMedia ? (
                  <Text style={styles.helperText}>Selected media is uploaded and ready to post.</Text>
                ) : null}
              </>
            )}

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>{isTextOnlyPost ? 'Text' : 'Caption'}</Text>
              <TextInput
                value={caption}
                onChangeText={setCaption}
                placeholder={isTextOnlyPost ? "What's happening?" : 'Write a caption...'}
                placeholderTextColor={Colors.text.tertiary}
                multiline
                maxLength={500}
                style={[styles.input, styles.textArea]}
              />
              <Text style={styles.counterText}>{charCount}/500</Text>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Location</Text>
              <TextInput
                value={location}
                onChangeText={setLocation}
                placeholder="Optional location"
                placeholderTextColor={Colors.text.tertiary}
                style={styles.input}
              />
            </View>

            {error ? <Text style={styles.errorText}>{error}</Text> : null}

            <Pressable
              disabled={!canSubmit}
              onPress={handleCreatePost}
              style={[styles.submitButton, !canSubmit && styles.submitButtonDisabled]}>
              {isSubmitting || isUploading ? (
                <ActivityIndicator color={Colors.white} />
              ) : (
                <Text style={styles.submitText}>Share</Text>
              )}
            </Pressable>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: Colors.overlay.dark,
  },
  keyboardWrap: {
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '92%',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    backgroundColor: Colors.bg.secondary,
    borderWidth: 1,
    borderColor: Colors.glass.borderBright,
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 24,
  },
  handle: {
    alignSelf: 'center',
    width: 44,
    height: 5,
    borderRadius: 999,
    backgroundColor: Colors.glass.borderBright,
    marginBottom: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  authorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: Colors.bg.tertiary,
  },
  eyebrow: {
    color: Colors.accent.teal,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  authorName: {
    color: Colors.text.primary,
    fontSize: 18,
    fontWeight: '700',
  },
  closeText: {
    color: Colors.text.secondary,
    fontSize: 14,
    fontWeight: '700',
  },
  content: {
    paddingTop: 18,
    gap: 14,
  },
  segmentWrap: {
    flexDirection: 'row',
    gap: 10,
  },
  segmentButton: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.glass.border,
    backgroundColor: Colors.glass.surface,
    paddingVertical: 12,
    alignItems: 'center',
  },
  segmentButtonActive: {
    borderColor: Colors.accent.purpleLight,
    backgroundColor: 'rgba(123,97,255,0.18)',
  },
  segmentLabel: {
    color: Colors.text.secondary,
    fontSize: 14,
    fontWeight: '700',
  },
  segmentLabelActive: {
    color: Colors.text.primary,
  },
  previewCard: {
    overflow: 'hidden',
    borderRadius: 22,
    backgroundColor: Colors.bg.tertiary,
    minHeight: 180,
  },
  previewImage: {
    width: '100%',
    height: 220,
  },
  previewPlaceholder: {
    minHeight: 180,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  previewTitle: {
    color: Colors.text.primary,
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 8,
  },
  previewMeta: {
    color: Colors.text.secondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  textPreviewPlaceholder: {
    minHeight: 160,
  },
  helperText: {
    color: Colors.text.tertiary,
    fontSize: 13,
    lineHeight: 19,
  },
  fieldGroup: {
    gap: 8,
  },
  pickerActions: {
    flexDirection: 'row',
    gap: 12,
  },
  pickerButton: {
    flex: 1,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.glass.borderBright,
    backgroundColor: Colors.glass.surface,
  },
  pickerButtonText: {
    color: Colors.text.primary,
    fontSize: 14,
    fontWeight: '700',
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  rowField: {
    flex: 1,
  },
  label: {
    color: Colors.text.secondary,
    fontSize: 13,
    fontWeight: '600',
  },
  input: {
    minHeight: 52,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.glass.border,
    backgroundColor: Colors.glass.surface,
    color: Colors.text.primary,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  textArea: {
    minHeight: 104,
    textAlignVertical: 'top',
  },
  counterText: {
    color: Colors.text.tertiary,
    fontSize: 12,
    textAlign: 'right',
  },
  errorText: {
    color: Colors.error,
    fontSize: 13,
    lineHeight: 18,
  },
  submitButton: {
    minHeight: 54,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.accent.purple,
    marginTop: 6,
  },
  submitButtonDisabled: {
    opacity: 0.55,
  },
  submitText: {
    color: Colors.white,
    fontSize: 15,
    fontWeight: '700',
  },
});
