import React, {useMemo, useRef, useState} from 'react';
import auth from '@react-native-firebase/auth';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Permission,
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
import {
  Defs,
  FeColorMatrix,
  Filter,
  Image as SvgImage,
} from 'react-native-svg';
import LinearGradient from 'react-native-linear-gradient';
import Svg from 'react-native-svg';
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
import {
  CreatePostMediaPayload,
  LocalMediaDraft,
  MediaResourceType,
  TextPostStyle,
} from '../../types';
import {createPost, uploadMedia} from '../../services/createPost';

const DEFAULT_IMAGE_TYPE = 'image/jpeg';
const DEFAULT_VIDEO_TYPE = 'video/mp4';
type CreatePostType = MediaResourceType | 'text';
type ImageFilterKey = 'original' | 'sepia' | 'mono' | 'cool' | 'warm';

const IMAGE_FILTER_OPTIONS: {key: ImageFilterKey; label: string}[] = [
  {key: 'original', label: 'Original'},
  {key: 'sepia', label: 'Sepia'},
  {key: 'mono', label: 'Mono'},
  {key: 'cool', label: 'Cool'},
  {key: 'warm', label: 'Warm'},
];
const DEFAULT_TEXT_POST_STYLE: TextPostStyle = {
  backgroundColor: '#2F3642',
  textColor: '#F8FAFC',
};
const TEXT_POST_BACKGROUND_OPTIONS = [
  '#2F3642',
  '#7C3AED',
  '#0F766E',
  '#BE123C',
  '#1D4ED8',
  '#92400E',
];
const TEXT_POST_TEXT_COLOR_OPTIONS = [
  '#F8FAFC',
  '#FDE68A',
  '#BFDBFE',
  '#FBCFE8',
  '#C7F9CC',
  '#1F2937',
];
const PREVIEW_IMAGE_HEIGHT = 220;
const FILTER_TRANSFORMATIONS: Record<Exclude<ImageFilterKey, 'original'>, string> = {
  sepia: 'e_sepia',
  mono: 'e_grayscale',
  cool: 'e_colorize:30,co_rgb:4f7cff',
  warm: 'e_colorize:22,co_rgb:f7b267',
};
const FILTER_MATRICES: Record<Exclude<ImageFilterKey, 'original'>, number[]> = {
  sepia: [
    0.393, 0.769, 0.189, 0, 0,
    0.349, 0.686, 0.168, 0, 0,
    0.272, 0.534, 0.131, 0, 0,
    0, 0, 0, 1, 0,
  ],
  mono: [
    0.33, 0.33, 0.33, 0, 0,
    0.33, 0.33, 0.33, 0, 0,
    0.33, 0.33, 0.33, 0, 0,
    0, 0, 0, 1, 0,
  ],
  cool: [
    0.95, 0, 0, 0, 0,
    0, 1, 0, 0, 6,
    0, 0.08, 1.12, 0, 12,
    0, 0, 0, 1, 0,
  ],
  warm: [
    1.08, 0.05, 0, 0, 12,
    0, 1, 0, 0, 6,
    0, 0, 0.9, 0, 0,
    0, 0, 0, 1, 0,
  ],
};

const requestAndroidPermission = async (permission?: Permission | null) => {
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

const buildTransformedCloudinaryUrl = (url: string, transformation: string) => {
  const uploadMarker = '/upload/';

  if (!url.includes(uploadMarker)) {
    return url;
  }

  return url.replace(uploadMarker, `/upload/${transformation}/`);
};

const applySelectedFilterToUploadedMedia = (
  uploaded: CreatePostMediaPayload,
  filter: ImageFilterKey,
): CreatePostMediaPayload => {
  if (filter === 'original' || uploaded.resourceType !== 'image') {
    return uploaded;
  }

  const transformation = FILTER_TRANSFORMATIONS[filter];

  return {
    ...uploaded,
    secureUrl: buildTransformedCloudinaryUrl(uploaded.secureUrl, transformation),
    thumbnailUrl: buildTransformedCloudinaryUrl(
      uploaded.thumbnailUrl || uploaded.secureUrl,
      transformation,
    ),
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
  const [uploadedMedia, setUploadedMedia] = useState<CreatePostMediaPayload | null>(null);
  const [error, setError] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState<ImageFilterKey>('original');
  const [isImageLoaded, setIsImageLoaded] = useState(false);
  const [textPostStyle, setTextPostStyle] = useState<TextPostStyle>(DEFAULT_TEXT_POST_STYLE);
  const uploadRequestRef = useRef(0);

  const charCount = caption.trim().length;
  const isTextOnlyPost = resourceType === 'text';
  const isImagePost = resourceType === 'image';
  const textPreviewCopy = caption.trim() || 'Your text post preview will show here.';
  const canSubmit = useMemo(() => {
    if (isTextOnlyPost) {
      return charCount > 0 && !isSubmitting;
    }

    if (isImagePost) {
      return Boolean(media.uri.trim()) && isImageLoaded && !isUploading && !isSubmitting;
    }

    return Boolean(uploadedMedia && media.uri.trim()) && !isUploading && !isSubmitting;
  }, [
    charCount,
    isImageLoaded,
    isImagePost,
    isSubmitting,
    isTextOnlyPost,
    isUploading,
    media.uri,
    uploadedMedia,
  ]);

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

      setUploadedMedia(nextUploadedMedia);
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

    const nextResourceType = resourceType === 'text' ? 'image' : resourceType;
    const nextMedia = mapAssetToDraft(asset, nextResourceType);
    setMedia(nextMedia);
    setSelectedFilter('original');
    setIsImageLoaded(nextResourceType === 'image' ? false : true);
    setUploadedMedia(null);
    setError('');

    if (nextResourceType === 'video') {
      await uploadPickedMedia(nextMedia);
    }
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
    setSelectedFilter('original');
    setIsImageLoaded(false);
    setTextPostStyle(DEFAULT_TEXT_POST_STYLE);
    setError('');
    setIsUploading(false);
  };

  const renderImagePreview = () => {
    if (!media.uri.trim()) {
      return null;
    }

    if (selectedFilter === 'original') {
      return (
        <Image
          source={{uri: media.uri.trim()}}
          style={styles.previewImage}
          resizeMode="cover"
          onLoad={() => setIsImageLoaded(true)}
          onError={() => {
            setIsImageLoaded(false);
            setError('Unable to load the selected image preview.');
          }}
        />
      );
    }

    return (
      <Svg width="100%" height={PREVIEW_IMAGE_HEIGHT} viewBox={`0 0 100 ${PREVIEW_IMAGE_HEIGHT}`}>
        <Defs>
          <Filter id="postPreviewFilter" x="0%" y="0%" width="100%" height="100%">
            <FeColorMatrix type="matrix" values={FILTER_MATRICES[selectedFilter]} />
          </Filter>
        </Defs>
        <SvgImage
          href={{uri: media.uri.trim()}}
          width="100%"
          height={PREVIEW_IMAGE_HEIGHT}
          preserveAspectRatio="xMidYMid slice"
          filter="url(#postPreviewFilter)"
          onLoad={() => setIsImageLoaded(true)}
        />
      </Svg>
    );
  };

  const ensureCameraPermissions = async () => {
    if (Platform.OS !== 'android') {
      return true;
    }

    const requiredPermissions: Permission[] = [PermissionsAndroid.PERMISSIONS.CAMERA];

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
          postType: 'text',
          location: location.trim(),
          textStyle: textPostStyle,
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
          : isImagePost && !isImageLoaded
            ? 'Please wait for the image preview to finish loading.'
            : 'Choose one image or video before posting.',
      );
      return;
    }

    if (resourceType === 'video' && !uploadedMedia) {
      setError('The selected media is not ready yet. Please try again in a moment.');
      return;
    }

    setError('');
    setIsSubmitting(true);

    try {
      const nextUploadedMedia =
        resourceType === 'image'
          ? applySelectedFilterToUploadedMedia(await uploadMedia(media), selectedFilter)
          : uploadedMedia;

      if (!nextUploadedMedia) {
        throw new Error('The selected media is not ready yet. Please try again in a moment.');
      }

      const createdPost = await createPost({
        caption: trimmedCaption,
        postType: nextUploadedMedia.resourceType,
        location: location.trim(),
        media: nextUploadedMedia,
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
              <>
                <View style={styles.previewCard}>
                  <View
                    style={[
                      styles.previewPlaceholder,
                      styles.textPreviewPlaceholder,
                      {backgroundColor: textPostStyle.backgroundColor},
                    ]}>
                    <Text
                      style={[
                        styles.textPostPreviewContent,
                        {color: textPostStyle.textColor},
                        !caption.trim() && styles.textPostPreviewPlaceholderText,
                      ]}>
                      {textPreviewCopy}
                    </Text>
                  </View>
                </View>

                <Text style={styles.helperText}>
                  Choose a background and text color for how this post will look in the feed.
                </Text>

                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>Background color</Text>
                  <View style={styles.colorOptionRow}>
                    {TEXT_POST_BACKGROUND_OPTIONS.map((color) => {
                      const active = textPostStyle.backgroundColor === color;
                      return (
                        <Pressable
                          key={color}
                          onPress={() => setTextPostStyle((current) => ({...current, backgroundColor: color}))}
                          style={[
                            styles.colorSwatch,
                            {backgroundColor: color},
                            active && styles.colorSwatchActive,
                          ]}>
                          {active ? <View style={styles.colorSwatchInner} /> : null}
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>Text color</Text>
                  <View style={styles.colorOptionRow}>
                    {TEXT_POST_TEXT_COLOR_OPTIONS.map((color) => {
                      const active = textPostStyle.textColor === color;
                      return (
                        <Pressable
                          key={color}
                          onPress={() => setTextPostStyle((current) => ({...current, textColor: color}))}
                          style={[
                            styles.colorSwatch,
                            styles.textColorSwatch,
                            {backgroundColor: color},
                            active && styles.colorSwatchActive,
                          ]}>
                          {active ? <View style={styles.textColorSwatchInner} /> : null}
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              </>
            ) : (
              <>
                <View style={styles.previewCard}>
                  {resourceType === 'image' && media.uri.trim() ? (
                    <View style={styles.previewShot}>
                      {renderImagePreview()}
                    </View>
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
                  {resourceType === 'image'
                    ? 'Pick one image, preview it with an Instagram-style filter, and the filtered result will be captured before upload when you tap Share.'
                    : 'Pick one video from the camera or gallery. It uploads through your backend right after selection, and the post record is created when you submit.'}
                </Text>

                <View style={styles.pickerActions}>
                  <Pressable style={styles.pickerButton} onPress={handleOpenCamera}>
                    <Text style={styles.pickerButtonText}>Open Camera</Text>
                  </Pressable>
                  <Pressable style={styles.pickerButton} onPress={handleOpenGallery}>
                    <Text style={styles.pickerButtonText}>Open Gallery</Text>
                  </Pressable>
                </View>

                {resourceType === 'image' && media.uri.trim() ? (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.filterList}>
                    {IMAGE_FILTER_OPTIONS.map((filterOption) => {
                      const active = selectedFilter === filterOption.key;
                      return (
                        <Pressable
                          key={filterOption.key}
                          style={[styles.filterChip, active && styles.filterChipActive]}
                          onPress={() => setSelectedFilter(filterOption.key)}>
                          <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                            {filterOption.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                ) : null}

                {isUploading ? (
                  <Text style={styles.helperText}>
                    {resourceType === 'image' ? 'Uploading image...' : 'Uploading media...'}
                  </Text>
                ) : uploadedMedia ? (
                  <Text style={styles.helperText}>Selected media is uploaded and ready to post.</Text>
                ) : resourceType === 'image' && media.uri.trim() ? (
                  <Text style={styles.helperText}>Selected image is ready. The chosen filter will be saved into the shared post.</Text>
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
  previewShot: {
    width: '100%',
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
  textPostPreviewContent: {
    fontSize: 28,
    fontWeight: '700',
    lineHeight: 38,
    textAlign: 'center',
  },
  textPostPreviewPlaceholderText: {
    opacity: 0.78,
  },
  helperText: {
    color: Colors.text.tertiary,
    fontSize: 13,
    lineHeight: 19,
  },
  fieldGroup: {
    gap: 8,
  },
  colorOptionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  colorSwatch: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorSwatchActive: {
    borderColor: Colors.white,
  },
  colorSwatchInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: 'rgba(255,255,255,0.92)',
  },
  textColorSwatch: {
    borderColor: 'rgba(255,255,255,0.22)',
  },
  textColorSwatchInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: 'rgba(15,23,42,0.86)',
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
  filterList: {
    gap: 10,
    paddingVertical: 2,
  },
  filterChip: {
    minHeight: 40,
    paddingHorizontal: 16,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: Colors.glass.border,
    backgroundColor: Colors.glass.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterChipActive: {
    borderColor: Colors.accent.teal,
    backgroundColor: 'rgba(78,205,196,0.18)',
  },
  filterChipText: {
    color: Colors.text.secondary,
    fontSize: 13,
    fontWeight: '700',
  },
  filterChipTextActive: {
    color: Colors.text.primary,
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
