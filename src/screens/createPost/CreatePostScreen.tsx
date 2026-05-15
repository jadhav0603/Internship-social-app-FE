import React, { useEffect, useMemo, useState } from 'react';
import auth from '@react-native-firebase/auth';
import {
  ActivityIndicator,
  Dimensions,
  Image,
  KeyboardAvoidingView,
  LayoutChangeEvent,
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
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  Defs,
  FeColorMatrix,
  Filter,
  Image as SvgImage,
  LinearGradient as SvgLinearGradient,
  Path,
  Rect,
  Stop,
} from 'react-native-svg';
import LinearGradient from 'react-native-linear-gradient';
import Svg from 'react-native-svg';
import {
  Asset,
  CameraOptions,
  ImageLibraryOptions,
  ImagePickerResponse,
  launchCamera,
  launchImageLibrary,
} from '../../services/mediaPicker';
import { RootStackParamList } from '../../navigation/RootNavigator';
import { Colors } from '../../theme/colors';
import { Gradients } from '../../theme/gradients';
import { useFeedStore } from '../../store/feedStore';
import {
  CreatePostMediaPayload,
  LocalMediaDraft,
  MediaResourceType,
  TextPostStyle,
} from '../../types';
import { createPost, uploadMedia } from '../../services/createPost';
import { useKeyboardSheetFix } from '../../hooks/useKeyboardSheetFix';
import { socialApi } from '../../api/socialApi';

const DEFAULT_IMAGE_TYPE = 'image/jpeg';
const DEFAULT_VIDEO_TYPE = 'video/mp4';
type CreatePostType = MediaResourceType | 'text';
type ImageFilterKey = 'original' | 'sepia' | 'mono' | 'cool' | 'warm';
type TextStylePopupKey = 'font' | 'size' | 'background' | 'textColor' | null;
type PendingPermissionAction = 'camera' | 'video' | 'gallery' | null;
type PermissionDialogState = {
  title: string;
  message: string;
} | null;

const IMAGE_FILTER_OPTIONS: { key: ImageFilterKey; label: string }[] = [
  { key: 'original', label: 'Original' },
  { key: 'sepia', label: 'Sepia' },
  { key: 'mono', label: 'Mono' },
  { key: 'cool', label: 'Cool' },
  { key: 'warm', label: 'Warm' },
];
const DEFAULT_TEXT_POST_STYLE: TextPostStyle = {
  backgroundColor: '#2F3642',
  textColor: '#F8FAFC',
  fontStyle: 'normal',
  fontWeight: '400',
  fontSize: 22,
};
const TEXT_SIZE_MIN = 14;
const TEXT_SIZE_MAX = 36;
const TEXT_SIZE_STEP = 2;
const TEXT_POST_FONT_STYLE_OPTIONS: Array<{
  key: string;
  label: string;
  fontStyle: NonNullable<TextPostStyle['fontStyle']>;
  fontWeight: NonNullable<TextPostStyle['fontWeight']>;
}> = [
    { key: 'regular', label: 'Regular', fontStyle: 'normal', fontWeight: '400' },
    { key: 'bold', label: 'Bold', fontStyle: 'normal', fontWeight: '700' },
    { key: 'italic', label: 'Italic', fontStyle: 'italic', fontWeight: '400' },
    { key: 'emphasis', label: 'Emphasis', fontStyle: 'italic', fontWeight: '700' },
  ];
const TEXT_POST_BACKGROUND_OPTIONS = [
  '#2F3642',
  '#7C3AED',
  '#0F766E',
  '#BE123C',
  '#1D4ED8',
  '#166534',
];
const TEXT_POST_TEXT_COLOR_OPTIONS = [
  '#F8FAFC',
  '#FDE68A',
  '#BFDBFE',
  '#FBCFE8',
  '#1F2937',
  '#FDBA74',
];
const PREVIEW_IMAGE_HEIGHT = 220;
const COLOR_SWATCH_COUNT = 6;
const COLOR_SWATCH_GAP = 10;
const COLOR_ROW_WIDTH = Dimensions.get('window').width - 36; // sheet paddingHorizontal 18 * 2
const COLOR_SWATCH_SIZE = Math.floor(
  (COLOR_ROW_WIDTH - COLOR_SWATCH_COUNT * COLOR_SWATCH_GAP) / (COLOR_SWATCH_COUNT + 1),
);
const COLOR_PICKER_PANEL_SIZE = Math.min(Dimensions.get('window').width - 72, 280);
const HUE_SLIDER_HEIGHT = 18;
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
    0.7, 0, 0, 0, 0.093,
    0, 0.7, 0, 0, 0.146,
    0, 0, 0.7, 0, 0.3,
    0, 0, 0, 1, 0,
  ],
  warm: [
    0.78, 0, 0, 0, 0.213,
    0, 0.78, 0, 0, 0.154,
    0, 0, 0.78, 0, 0.089,
    0, 0, 0, 1, 0,
  ],
};

type RgbColor = {
  r: number;
  g: number;
  b: number;
};

type HsvColor = {
  h: number;
  s: number;
  v: number;
};

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

const normalizeHexColor = (value: string) => {
  const cleanedValue = value.trim().replace(/^#/, '').replace(/[^0-9a-fA-F]/g, '').slice(0, 6);
  return cleanedValue ? `#${cleanedValue.toUpperCase()}` : '#';
};

const isFullHexColor = (value: string) => /^#[0-9A-F]{6}$/.test(value);

const hexToRgb = (hex: string): RgbColor | null => {
  const normalizedHex = normalizeHexColor(hex);

  if (!isFullHexColor(normalizedHex)) {
    return null;
  }

  const value = normalizedHex.slice(1);

  return {
    r: Number.parseInt(value.slice(0, 2), 16),
    g: Number.parseInt(value.slice(2, 4), 16),
    b: Number.parseInt(value.slice(4, 6), 16),
  };
};

const rgbToHex = ({ r, g, b }: RgbColor) =>
  `#${[r, g, b]
    .map((channel) => clamp(Math.round(channel), 0, 255).toString(16).padStart(2, '0').toUpperCase())
    .join('')}`;

const rgbToHsv = ({ r, g, b }: RgbColor): HsvColor => {
  const red = r / 255;
  const green = g / 255;
  const blue = b / 255;
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const delta = max - min;

  let hue = 0;

  if (delta !== 0) {
    if (max === red) {
      hue = 60 * (((green - blue) / delta) % 6);
    } else if (max === green) {
      hue = 60 * ((blue - red) / delta + 2);
    } else {
      hue = 60 * ((red - green) / delta + 4);
    }
  }

  return {
    h: hue < 0 ? hue + 360 : hue,
    s: max === 0 ? 0 : delta / max,
    v: max,
  };
};

const hsvToRgb = ({ h, s, v }: HsvColor): RgbColor => {
  const normalizedHue = ((h % 360) + 360) % 360;
  const chroma = v * s;
  const x = chroma * (1 - Math.abs(((normalizedHue / 60) % 2) - 1));
  const match = v - chroma;

  let red = 0;
  let green = 0;
  let blue = 0;

  if (normalizedHue < 60) {
    red = chroma;
    green = x;
  } else if (normalizedHue < 120) {
    red = x;
    green = chroma;
  } else if (normalizedHue < 180) {
    green = chroma;
    blue = x;
  } else if (normalizedHue < 240) {
    green = x;
    blue = chroma;
  } else if (normalizedHue < 300) {
    red = x;
    blue = chroma;
  } else {
    red = chroma;
    blue = x;
  }

  return {
    r: Math.round((red + match) * 255),
    g: Math.round((green + match) * 255),
    b: Math.round((blue + match) * 255),
  };
};

const hasAndroidPermission = async (permission?: Permission | null) => {
  if (Platform.OS !== 'android' || !permission) {
    return true;
  }

  return PermissionsAndroid.check(permission);
};

const requestAndroidPermission = async (permission?: Permission | null) => {
  if (Platform.OS !== 'android' || !permission) {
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

const inferAssetResourceType = (asset: Asset): MediaResourceType => {
  if (asset.type?.startsWith('video/')) {
    return 'video';
  }

  return 'image';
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
  const { prependPost } = useFeedStore();
  const currentUser = auth().currentUser;
  const fallbackName = currentUser?.displayName?.trim() || currentUser?.email?.split('@')[0] || 'Creator';
  const fallbackAvatar = currentUser?.photoURL || `https://i.pravatar.cc/150?u=${currentUser?.uid || 'creator'}`;

  const [resourceType, setResourceType] = useState<CreatePostType>('image');
  const [caption, setCaption] = useState('');
  const [location, setLocation] = useState('');
  const [media, setMedia] = useState<LocalMediaDraft>(getDefaultMediaDraft('image'));
  const [error, setError] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState<ImageFilterKey>('original');
  const [isImageLoaded, setIsImageLoaded] = useState(false);
  const [textPostStyle, setTextPostStyle] = useState<TextPostStyle>(DEFAULT_TEXT_POST_STYLE);
  const [activeTextStylePopup, setActiveTextStylePopup] = useState<TextStylePopupKey>(null);
  const [backgroundHexInput, setBackgroundHexInput] = useState(
    DEFAULT_TEXT_POST_STYLE.backgroundColor || '#2F3642',
  );
  const [textHexInput, setTextHexInput] = useState(
    DEFAULT_TEXT_POST_STYLE.textColor || '#F8FAFC',
  );
  const [colorPickerPanelWidth, setColorPickerPanelWidth] = useState(COLOR_PICKER_PANEL_SIZE);
  const [isMediaPickerVisible, setIsMediaPickerVisible] = useState(false);
  const [permissionDialog, setPermissionDialog] = useState<PermissionDialogState>(null);
  const [pendingPermissionAction, setPendingPermissionAction] =
    useState<PendingPermissionAction>(null);
  const [userProfile, setUserProfile] = useState<{ displayName: string; photoURL: string } | null>(null);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const profile = await socialApi.getMyProfile();
        if (profile) {
          setUserProfile({
            displayName: profile.displayName,
            photoURL: profile.photoURL,
          });
        }
      } catch (err) {
        console.log('Error fetching updated profile:', err);
      }
    };
    fetchProfile();
  }, []);

  const {
    rootRef,
    keyboardOffset,
    maxAvailableHeight,
    onSheetLayout,
  } = useKeyboardSheetFix({
    minHeight: 320,
    topGap: 16,
  });

  const charCount = caption.trim().length;
  const isTextOnlyPost = resourceType === 'text';
  const isImagePost = resourceType === 'image';
  const isMediaPost = resourceType !== 'text';
  const activeTextFontStyleKey =
    TEXT_POST_FONT_STYLE_OPTIONS.find(
      (option) =>
        option.fontStyle === (textPostStyle.fontStyle || DEFAULT_TEXT_POST_STYLE.fontStyle) &&
        option.fontWeight === (textPostStyle.fontWeight || DEFAULT_TEXT_POST_STYLE.fontWeight),
    )?.key || TEXT_POST_FONT_STYLE_OPTIONS[0].key;
  const activeFontStyleLabel =
    TEXT_POST_FONT_STYLE_OPTIONS.find((option) => option.key === activeTextFontStyleKey)?.label ||
    'Regular';
  const activeTextSize =
    textPostStyle.fontSize ?? DEFAULT_TEXT_POST_STYLE.fontSize ?? TEXT_SIZE_MIN;
  const activeBackgroundHsv = useMemo(() => {
    const rgb = hexToRgb(textPostStyle.backgroundColor || DEFAULT_TEXT_POST_STYLE.backgroundColor || '#2F3642');
    return rgb ? rgbToHsv(rgb) : { h: 0, s: 0, v: 0 };
  }, [textPostStyle.backgroundColor]);
  const activeTextColorHsv = useMemo(() => {
    const rgb = hexToRgb(textPostStyle.textColor || DEFAULT_TEXT_POST_STYLE.textColor || '#F8FAFC');
    return rgb ? rgbToHsv(rgb) : { h: 0, s: 0, v: 1 };
  }, [textPostStyle.textColor]);
  const activeHueColor = useMemo(
    () => rgbToHex(hsvToRgb({ h: activeBackgroundHsv.h, s: 1, v: 1 })),
    [activeBackgroundHsv.h],
  );
  const activeTextHueColor = useMemo(
    () => rgbToHex(hsvToRgb({ h: activeTextColorHsv.h, s: 1, v: 1 })),
    [activeTextColorHsv.h],
  );
  const pickerThumbLeft = activeBackgroundHsv.s * colorPickerPanelWidth;
  const pickerThumbTop = (1 - activeBackgroundHsv.v) * colorPickerPanelWidth;
  const hueThumbLeft = (activeBackgroundHsv.h / 360) * colorPickerPanelWidth;
  const textPickerThumbLeft = activeTextColorHsv.s * colorPickerPanelWidth;
  const textPickerThumbTop = (1 - activeTextColorHsv.v) * colorPickerPanelWidth;
  const textHueThumbLeft = (activeTextColorHsv.h / 360) * colorPickerPanelWidth;
  const canSubmit = useMemo(() => {
    if (isTextOnlyPost) {
      return charCount > 0 && !isSubmitting;
    }

    if (isImagePost) {
      return Boolean(media.uri.trim()) && isImageLoaded && !isSubmitting;
    }

    return Boolean(media.uri.trim()) && !isUploading && !isSubmitting;
  }, [
    charCount,
    isImageLoaded,
    isImagePost,
    isSubmitting,
    isTextOnlyPost,
    isUploading,
    media.uri,
  ]);

  useEffect(() => {
    setBackgroundHexInput(
      normalizeHexColor(textPostStyle.backgroundColor || DEFAULT_TEXT_POST_STYLE.backgroundColor || '#2F3642'),
    );
  }, [textPostStyle.backgroundColor]);

  useEffect(() => {
    setTextHexInput(
      normalizeHexColor(textPostStyle.textColor || DEFAULT_TEXT_POST_STYLE.textColor || '#F8FAFC'),
    );
  }, [textPostStyle.textColor]);

  const galleryPickerOptions = useMemo<ImageLibraryOptions>(() => ({
    mediaType: 'mixed',
    selectionLimit: 1,
    quality: 0.8,
    videoQuality: 'medium',
    maxWidth: 1600,
    maxHeight: 1600,
    presentationStyle: 'fullScreen',
    includeExtra: false,
  }), []);

  const photoCameraOptions = useMemo<CameraOptions>(() => ({
    mediaType: 'photo',
    selectionLimit: 1,
    quality: 0.9,
    presentationStyle: 'fullScreen',
    includeExtra: false,
  }), []);

  const videoCameraOptions = useMemo<CameraOptions>(() => ({
    mediaType: 'video',
    selectionLimit: 1,
    quality: 0.9,
    videoQuality: 'high',
    presentationStyle: 'fullScreen',
    includeExtra: false,
    durationLimit: 60,
  }), []);

  const applyPickedAsset = async (asset?: Asset) => {
    if (!asset?.uri) {
      setError('The selected media did not include a usable file URI.');
      return;
    }

    const nextResourceType = inferAssetResourceType(asset);
    const nextMedia = mapAssetToDraft(asset, nextResourceType);
    setResourceType(nextResourceType);
    setMedia(nextMedia);
    setSelectedFilter('original');
    setIsImageLoaded(nextResourceType === 'image' ? false : true);
    setError('');
  };

  const handlePickerResponse = async (
    response: ImagePickerResponse,
  ) => {
    if (response.didCancel) {
      return;
    }

    if (response.errorCode) {
      const message = response.errorMessage || 'Unable to access media picker.';
      setError(message);

      if (response.errorCode === 'permission') {
        setPermissionDialog({
          title: 'Permission needed',
          message,
        });
      }
      return;
    }

    await applyPickedAsset(response.assets?.[0]);
  };

  const handleOpenMediaPicker = () => {
    if (isTextOnlyPost) {
      return;
    }

    setIsMediaPickerVisible(true);
  };

  const openPermissionDialog = (message: string, action: PendingPermissionAction) => {
    setPendingPermissionAction(action);
    setPermissionDialog({
      title: 'Permission needed',
      message,
    });
  };

  const ensurePermissions = async (
    permissions: Permission[],
    action: Exclude<PendingPermissionAction, null>,
    errorMessage: string,
    dialogMessage: string,
  ) => {
    if (Platform.OS !== 'android') {
      return true;
    }

    for (const permission of permissions) {
      const alreadyGranted = await hasAndroidPermission(permission);
      if (!alreadyGranted) {
        setError(errorMessage);
        openPermissionDialog(dialogMessage, action);
        return false;
      }
    }

    return true;
  };

  const ensureCameraPermissions = async (action: Exclude<PendingPermissionAction, null>) =>
    ensurePermissions(
      [PermissionsAndroid.PERMISSIONS.CAMERA],
      action,
      'Camera permission is required to capture media.',
      'Allow camera access to capture media.',
    );


  const launchPendingMediaCapture = async (action: Exclude<PendingPermissionAction, null>) => {
    const response =
      action === 'camera'
        ? await launchCamera(photoCameraOptions)
        : action === 'video'
          ? await launchCamera(videoCameraOptions)
          : await launchImageLibrary(galleryPickerOptions);

    await handlePickerResponse(response);
  };

  const handlePermissionDialogClose = () => {
    setPermissionDialog(null);
    setPendingPermissionAction(null);
  };

  const handleAllowPermission = async () => {
    if (!pendingPermissionAction) {
      setPermissionDialog(null);
      return;
    }

    setPermissionDialog(null);
    const actionToRun = pendingPermissionAction;
    const granted =
      actionToRun === 'gallery'
        ? true
        : await requestAndroidPermission(PermissionsAndroid.PERMISSIONS.CAMERA);

    if (!granted) {
      setError('Camera permission is required to capture media.');
      openPermissionDialog('Allow camera access to capture media.', actionToRun);
      return;
    }

    setPendingPermissionAction(null);
    await launchPendingMediaCapture(actionToRun);
  };

  const handleOpenCamera = async () => {
    if (isTextOnlyPost) {
      return;
    }

    setIsMediaPickerVisible(false);
    setError('');
    const permissionGranted = await ensureCameraPermissions('camera');
    if (!permissionGranted) {
      return;
    }

    await launchPendingMediaCapture('camera');
  };

  const handleChangeType = (nextType: CreatePostType) => {
    setResourceType(nextType);
    setMedia(getDefaultMediaDraft(nextType === 'text' ? 'image' : nextType));
    setSelectedFilter('original');
    setIsImageLoaded(false);
    setTextPostStyle(DEFAULT_TEXT_POST_STYLE);
    setActiveTextStylePopup(null);
    setIsMediaPickerVisible(false);
    setError('');
    setIsUploading(false);
  };

  const applyBackgroundColor = (color: string) => {
    setTextPostStyle((current) => ({
      ...current,
      backgroundColor: color,
    }));
  };

  const applyTextColor = (color: string) => {
    setTextPostStyle((current) => ({
      ...current,
      textColor: color,
    }));
  };

  const resetBackgroundColor = () => {
    applyBackgroundColor(DEFAULT_TEXT_POST_STYLE.backgroundColor || '#2F3642');
  };

  const resetTextColor = () => {
    applyTextColor(DEFAULT_TEXT_POST_STYLE.textColor || '#F8FAFC');
  };

  const updateBackgroundColorFromPanel = (x: number, y: number) => {
    const safeWidth = Math.max(colorPickerPanelWidth, 1);
    const saturation = clamp(x / safeWidth, 0, 1);
    const value = clamp(1 - y / safeWidth, 0, 1);
    const nextColor = rgbToHex(
      hsvToRgb({
        h: activeBackgroundHsv.h,
        s: saturation,
        v: value,
      }),
    );

    applyBackgroundColor(nextColor);
  };

  const updateBackgroundHue = (x: number) => {
    const safeWidth = Math.max(colorPickerPanelWidth, 1);
    const hue = clamp((x / safeWidth) * 360, 0, 360);
    const nextColor = rgbToHex(
      hsvToRgb({
        h: hue,
        s: activeBackgroundHsv.s,
        v: activeBackgroundHsv.v,
      }),
    );

    applyBackgroundColor(nextColor);
  };

  const updateTextColorFromPanel = (x: number, y: number) => {
    const safeWidth = Math.max(colorPickerPanelWidth, 1);
    const saturation = clamp(x / safeWidth, 0, 1);
    const value = clamp(1 - y / safeWidth, 0, 1);
    const nextColor = rgbToHex(
      hsvToRgb({
        h: activeTextColorHsv.h,
        s: saturation,
        v: value,
      }),
    );

    applyTextColor(nextColor);
  };

  const updateTextHue = (x: number) => {
    const safeWidth = Math.max(colorPickerPanelWidth, 1);
    const hue = clamp((x / safeWidth) * 360, 0, 360);
    const nextColor = rgbToHex(
      hsvToRgb({
        h: hue,
        s: activeTextColorHsv.s,
        v: activeTextColorHsv.v,
      }),
    );

    applyTextColor(nextColor);
  };

  const handleColorPanelLayout = (event: LayoutChangeEvent) => {
    const { width } = event.nativeEvent.layout;
    if (width > 0 && width !== colorPickerPanelWidth) {
      setColorPickerPanelWidth(width);
    }
  };

  const renderImagePreview = () => {
    if (!media.uri.trim()) {
      return null;
    }

    if (selectedFilter === 'original') {
      return (
        <Image
          source={{ uri: media.uri.trim() }}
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

    const containerWidth = Dimensions.get('window').width - 36; // sheet paddingHorizontal 18 * 2

    return (
      <Svg
        width={containerWidth}
        height={PREVIEW_IMAGE_HEIGHT}
        viewBox={`0 0 ${containerWidth} ${PREVIEW_IMAGE_HEIGHT}`}
        style={styles.previewImage}
      >
        <Defs>
          <Filter id="postPreviewFilter" x="0%" y="0%" width="100%" height="100%">
            <FeColorMatrix type="matrix" values={FILTER_MATRICES[selectedFilter]} />
          </Filter>
        </Defs>
        <SvgImage
          href={{ uri: media.uri.trim() }}
          width={containerWidth}
          height={PREVIEW_IMAGE_HEIGHT}
          preserveAspectRatio="xMidYMid slice"
          filter="url(#postPreviewFilter)"
          onLoad={() => setIsImageLoaded(true)}
        />
      </Svg>
    );
  };

  const handleOpenGallery = async () => {
    if (isTextOnlyPost) {
      return;
    }

    setIsMediaPickerVisible(false);
    setError('');
    
    // Directly launch gallery without redundant manual permission checks
    await launchPendingMediaCapture('gallery');
  };

  const handleOpenVideoPicker = async () => {
    if (isTextOnlyPost) {
      return;
    }

    setIsMediaPickerVisible(false);
    setError('');
    const permissionGranted = await ensureCameraPermissions('video');
    if (!permissionGranted) {
      return;
    }

    await launchPendingMediaCapture('video');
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

    setError('');
    setIsSubmitting(true);
    setIsUploading(true);

    try {
      const nextUploadedMedia =
        resourceType === 'image'
          ? applySelectedFilterToUploadedMedia(await uploadMedia(media), selectedFilter)
          : await uploadMedia(media);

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
      setIsUploading(false);
      setIsSubmitting(false);
    }
  };

  const renderTextStylePopupContent = () => {
    if (!activeTextStylePopup) {
      return null;
    }

    if (activeTextStylePopup === 'font') {
      return (
        <View style={styles.fieldGroup}>
          <View style={styles.fontStyleOptionRow}>
            {TEXT_POST_FONT_STYLE_OPTIONS.map((option) => {
              const active = activeTextFontStyleKey === option.key;
              return (
                <Pressable
                  key={option.key}
                  onPress={() =>
                    setTextPostStyle((current) => ({
                      ...current,
                      fontStyle: option.fontStyle,
                      fontWeight: option.fontWeight,
                    }))
                  }
                  style={[styles.fontStyleChip, active && styles.fontStyleChipActive]}>
                  <Text
                    style={[
                      styles.fontStyleChipText,
                      active && styles.fontStyleChipTextActive,
                      {
                        fontStyle: option.fontStyle,
                        fontWeight: option.fontWeight,
                      },
                    ]}>
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      );
    }

    if (activeTextStylePopup === 'size') {
      return (
        <View style={[styles.fieldGroup, styles.textSizePopupContent]}>
          <View style={styles.textSizeRow}>
            <Pressable
              onPress={() =>
                setTextPostStyle((current) => ({
                  ...current,
                  fontSize: Math.max(
                    TEXT_SIZE_MIN,
                    (current.fontSize || DEFAULT_TEXT_POST_STYLE.fontSize!) - TEXT_SIZE_STEP,
                  ),
                }))
              }
              disabled={activeTextSize <= TEXT_SIZE_MIN}
              style={[
                styles.textSizeButton,
                activeTextSize <= TEXT_SIZE_MIN && styles.textSizeButtonDisabled,
              ]}>
              <Text style={styles.textSizeButtonLabel}>A-</Text>
            </Pressable>
            <Text style={styles.textSizeValue}>{activeTextSize}</Text>
            <Pressable
              onPress={() =>
                setTextPostStyle((current) => ({
                  ...current,
                  fontSize: Math.min(
                    TEXT_SIZE_MAX,
                    (current.fontSize || DEFAULT_TEXT_POST_STYLE.fontSize!) + TEXT_SIZE_STEP,
                  ),
                }))
              }
              disabled={activeTextSize >= TEXT_SIZE_MAX}
              style={[
                styles.textSizeButton,
                activeTextSize >= TEXT_SIZE_MAX && styles.textSizeButtonDisabled,
              ]}>
              <Text style={styles.textSizeButtonLabel}>A+</Text>
            </Pressable>
          </View>
        </View>
      );
    }

    if (activeTextStylePopup === 'background') {
      return (
        <View style={styles.fieldGroup}>
          <View
            onLayout={handleColorPanelLayout}
            onStartShouldSetResponder={() => true}
            onMoveShouldSetResponder={() => true}
            onResponderGrant={(event) => {
              const { locationX, locationY } = event.nativeEvent;
              updateBackgroundColorFromPanel(locationX, locationY);
            }}
            onResponderMove={(event) => {
              const { locationX, locationY } = event.nativeEvent;
              updateBackgroundColorFromPanel(locationX, locationY);
            }}
            style={styles.colorPickerPanel}>
            <View style={[styles.colorPickerBaseLayer, { backgroundColor: activeHueColor }]} />
            <LinearGradient
              colors={['#FFFFFF', 'rgba(255,255,255,0)']}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={styles.colorPickerWhiteOverlay}
            />
            <LinearGradient
              colors={['rgba(0,0,0,0)', '#000000']}
              start={{ x: 0.5, y: 0 }}
              end={{ x: 0.5, y: 1 }}
              style={styles.colorPickerBlackOverlay}
            />
            <View
              pointerEvents="none"
              style={[
                styles.colorPickerThumb,
                {
                  left: clamp(pickerThumbLeft, 0, colorPickerPanelWidth) - 11,
                  top: clamp(pickerThumbTop, 0, colorPickerPanelWidth) - 11,
                },
              ]}
            />
          </View>

          <View
            onStartShouldSetResponder={() => true}
            onMoveShouldSetResponder={() => true}
            onResponderGrant={(event) => {
              updateBackgroundHue(event.nativeEvent.locationX);
            }}
            onResponderMove={(event) => {
              updateBackgroundHue(event.nativeEvent.locationX);
            }}
            style={styles.hueSliderTrack}>
            <LinearGradient
              colors={['#FF0000', '#FFFF00', '#00FF00', '#00FFFF', '#0000FF', '#FF00FF', '#FF0000']}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={styles.hueSliderGradient}
            />
            <View
              pointerEvents="none"
              style={[
                styles.hueSliderThumb,
                {
                  left: clamp(hueThumbLeft, 0, colorPickerPanelWidth) - 10,
                },
              ]}
            />
          </View>

          <View style={styles.colorPickerFooterRow}>
            <View
              style={[
                styles.colorPickerPreviewSwatch,
                { backgroundColor: textPostStyle.backgroundColor || DEFAULT_TEXT_POST_STYLE.backgroundColor },
              ]}
            />
            <TextInput
              value={backgroundHexInput}
              onChangeText={(value) => {
                const normalizedValue = normalizeHexColor(value);
                setBackgroundHexInput(normalizedValue);

                if (isFullHexColor(normalizedValue)) {
                  applyBackgroundColor(normalizedValue);
                }
              }}
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={7}
              placeholder="#2F3642"
              placeholderTextColor={Colors.text.tertiary}
              style={styles.colorPickerHexInput}
            />
          </View>

          <View style={styles.popupColorGrid}>
            <Pressable
              onPress={resetBackgroundColor}
              style={[
                styles.colorSwatch,
                styles.textPostColorSwatch,
                styles.resetColorSwatch,
                textPostStyle.backgroundColor === DEFAULT_TEXT_POST_STYLE.backgroundColor &&
                  styles.colorSwatchActive,
              ]}>
              <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
                <Path d="M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2m3 0v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6h14zM10 11v6M14 11v6" stroke={Colors.text.primary} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
              </Svg>
            </Pressable>
            {TEXT_POST_BACKGROUND_OPTIONS.map((color) => {
              const active = textPostStyle.backgroundColor === color;
              return (
                <Pressable
                  key={color}
                  onPress={() => applyBackgroundColor(color)}
                  style={[
                    styles.colorSwatch,
                    styles.textPostColorSwatch,
                    { backgroundColor: color },
                    active && styles.colorSwatchActive,
                  ]}>
                  {active ? <View style={styles.colorSwatchInner} /> : null}
                </Pressable>
              );
            })}
          </View>
        </View>
      );
    }

    return (
      <View style={styles.fieldGroup}>
        <View
          onLayout={handleColorPanelLayout}
          onStartShouldSetResponder={() => true}
          onMoveShouldSetResponder={() => true}
          onResponderGrant={(event) => {
            const { locationX, locationY } = event.nativeEvent;
            updateTextColorFromPanel(locationX, locationY);
          }}
          onResponderMove={(event) => {
            const { locationX, locationY } = event.nativeEvent;
            updateTextColorFromPanel(locationX, locationY);
          }}
          style={styles.colorPickerPanel}>
          <View style={[styles.colorPickerBaseLayer, { backgroundColor: activeTextHueColor }]} />
          <LinearGradient
            colors={['#FFFFFF', 'rgba(255,255,255,0)']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={styles.colorPickerWhiteOverlay}
          />
          <LinearGradient
            colors={['rgba(0,0,0,0)', '#000000']}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={styles.colorPickerBlackOverlay}
          />
          <View
            pointerEvents="none"
            style={[
              styles.colorPickerThumb,
              {
                left: clamp(textPickerThumbLeft, 0, colorPickerPanelWidth) - 11,
                top: clamp(textPickerThumbTop, 0, colorPickerPanelWidth) - 11,
              },
            ]}
          />
        </View>

        <View
          onStartShouldSetResponder={() => true}
          onMoveShouldSetResponder={() => true}
          onResponderGrant={(event) => {
            updateTextHue(event.nativeEvent.locationX);
          }}
          onResponderMove={(event) => {
            updateTextHue(event.nativeEvent.locationX);
          }}
          style={styles.hueSliderTrack}>
          <LinearGradient
            colors={['#FF0000', '#FFFF00', '#00FF00', '#00FFFF', '#0000FF', '#FF00FF', '#FF0000']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={styles.hueSliderGradient}
          />
          <View
            pointerEvents="none"
            style={[
              styles.hueSliderThumb,
              {
                left: clamp(textHueThumbLeft, 0, colorPickerPanelWidth) - 10,
              },
            ]}
          />
        </View>

        <View style={styles.colorPickerFooterRow}>
          <View
            style={[
              styles.colorPickerPreviewSwatch,
              { backgroundColor: textPostStyle.textColor || DEFAULT_TEXT_POST_STYLE.textColor },
            ]}
          />
          <TextInput
            value={textHexInput}
            onChangeText={(value) => {
              const normalizedValue = normalizeHexColor(value);
              setTextHexInput(normalizedValue);

              if (isFullHexColor(normalizedValue)) {
                applyTextColor(normalizedValue);
              }
            }}
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={7}
            placeholder="#F8FAFC"
            placeholderTextColor={Colors.text.tertiary}
            style={styles.colorPickerHexInput}
          />
        </View>

        <View style={styles.popupColorGrid}>
          <Pressable
            onPress={resetTextColor}
            style={[
              styles.colorSwatch,
              styles.textPostColorSwatch,
              styles.resetColorSwatch,
              styles.textColorSwatch,
              textPostStyle.textColor === DEFAULT_TEXT_POST_STYLE.textColor &&
                styles.colorSwatchActive,
            ]}>
            <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
              <Path d="M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2m3 0v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6h14zM10 11v6M14 11v6" stroke={Colors.text.primary} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
            </Svg>
          </Pressable>
          {TEXT_POST_TEXT_COLOR_OPTIONS.map((color) => {
            const active = textPostStyle.textColor === color;
            return (
              <Pressable
                key={color}
                onPress={() => applyTextColor(color)}
                style={[
                  styles.colorSwatch,
                  styles.textPostColorSwatch,
                  styles.textColorSwatch,
                  { backgroundColor: color },
                  active && styles.colorSwatchActive,
                ]}>
                {active ? <View style={styles.textColorSwatchInner} /> : null}
              </Pressable>
            );
          })}
        </View>
      </View>
    );
  };

  return (
    <View ref={rootRef} style={styles.overlay}>
      <Pressable style={StyleSheet.absoluteFill} onPress={() => navigation.goBack()} />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardWrap}>
        <View 
          onLayout={onSheetLayout}
          style={[
            styles.sheet,
            maxAvailableHeight ? { maxHeight: maxAvailableHeight } : null,
            { transform: [{ translateY: Platform.OS === 'android' ? -(keyboardOffset + 20) : 0 }] }
          ]}>
          <View style={styles.handle} />

          <View style={styles.header}>
            <View style={styles.authorRow}>
              <Image source={{ uri: userProfile?.photoURL || fallbackAvatar }} style={styles.avatar} />
              <View>
                <Text style={styles.eyebrow}>Create Post</Text>
                <Text style={styles.authorName}>{userProfile?.displayName || fallbackName}</Text>
              </View>
            </View>
            <Pressable
              hitSlop={10}
              onPress={() => navigation.goBack()}
              style={styles.closeButton}>
              <Text style={styles.closeButtonText}>X</Text>
            </Pressable>
          </View>

          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={[
              styles.content,
              keyboardOffset > 0 ? { paddingBottom: 100 } : { paddingBottom: 40 }
            ]}
            showsVerticalScrollIndicator={false}>
            <View style={styles.segmentWrap}>
              {(['image', 'text'] as CreatePostType[]).map((type) => {
                const active = type === 'image' ? isMediaPost : resourceType === type;
                const gradientId = `segmentGradient-${type}`;
                const segmentColor = active
                  ? Gradients.addButton[0]
                  : Colors.text.secondary;
                const segmentDetailColor = active
                  ? Colors.bg.secondary
                  : segmentColor;
                return (
                  <Pressable
                    key={type}
                    style={styles.segmentButton}
                    onPress={() => handleChangeType(type)}>
                    {type === 'image' ? (
                      <View style={styles.segmentIconLabelWrap}>
                        <Svg width={28} height={28} viewBox="0 0 24 24">
                          {active ? (
                            <Defs>
                              <SvgLinearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
                                <Stop offset="0%" stopColor={Gradients.addButton[0]} />
                                <Stop offset="100%" stopColor={Gradients.addButton[1]} />
                              </SvgLinearGradient>
                            </Defs>
                          ) : null}
                          <Rect
                            x="3.5"
                            y="4.5"
                            width="17"
                            height="15"
                            rx="3"
                            stroke={active ? `url(#${gradientId})` : segmentColor}
                            strokeWidth="1.8"
                            fill={active ? `url(#${gradientId})` : 'none'}
                          />
                          <Path
                            d="M7.5 15.5L10.2 12.8C10.6 12.4 11.2 12.4 11.6 12.8L13.4 14.6C13.8 15 14.4 15 14.8 14.6L16.5 12.9C16.9 12.5 17.5 12.5 17.9 12.9L20 15"
                            stroke={segmentDetailColor}
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            fill="none"
                          />
                          <Path
                            d="M9 9.25H9.01"
                            stroke={segmentDetailColor}
                            strokeWidth="2.2"
                            strokeLinecap="round"
                          />
                        </Svg>
                        <Text
                          style={[
                            styles.segmentLabel,
                            styles.segmentLabelImage,
                            active && styles.segmentLabelActive,
                          ]}>
                          Media
                        </Text>
                      </View>
                    ) : type === 'text' ? (
                      <View style={styles.segmentIconLabelWrap}>
                        <Svg width={28} height={28} viewBox="0 0 24 24">
                          {active ? (
                            <Defs>
                              <SvgLinearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
                                <Stop offset="0%" stopColor={Gradients.addButton[0]} />
                                <Stop offset="100%" stopColor={Gradients.addButton[1]} />
                              </SvgLinearGradient>
                            </Defs>
                          ) : null}
                          <Path
                            d="M6 3.5H15L19 7.5V20C19 20.8 18.3 21.5 17.5 21.5H6.5C5.7 21.5 5 20.8 5 20V5C5 4.2 5.7 3.5 6.5 3.5Z"
                            stroke={active ? `url(#${gradientId})` : segmentColor}
                            strokeWidth="1.8"
                            strokeLinejoin="round"
                            fill={active ? `url(#${gradientId})` : 'none'}
                          />
                          <Path
                            d="M15 3.5V7.5H19"
                            stroke={segmentDetailColor}
                            strokeWidth="1.8"
                            strokeLinejoin="round"
                            fill="none"
                          />
                          <Path
                            d="M8 10H13"
                            stroke={segmentDetailColor}
                            strokeWidth="1.6"
                            strokeLinecap="round"
                          />
                          <Path
                            d="M8 13H11.5"
                            stroke={segmentDetailColor}
                            strokeWidth="1.6"
                            strokeLinecap="round"
                          />
                          <Path
                            d="M13.8 16.8L18.6 12C19 11.6 19.7 11.6 20.1 12L20.9 12.8C21.3 13.2 21.3 13.9 20.9 14.3L16.1 19.1L13.2 19.7L13.8 16.8Z"
                            stroke={segmentDetailColor}
                            strokeWidth="1.6"
                            strokeLinejoin="round"
                            fill="none"
                          />
                        </Svg>
                        <Text
                          style={[
                            styles.segmentLabel,
                            styles.segmentLabelImage,
                            active && styles.segmentLabelActive,
                          ]}>
                          Text
                        </Text>
                      </View>
                    ) : (
                      <Text style={[styles.segmentLabel, active && styles.segmentLabelActive]}>
                        {type}
                      </Text>
                    )}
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
                      { backgroundColor: textPostStyle.backgroundColor },
                    ]}>
                    
                    <TextInput
                      value={caption}
                      onChangeText={setCaption}
                      placeholder="Type your post here..."
                      placeholderTextColor={textPostStyle.textColor}
                      multiline
                      maxLength={500}
                      textAlignVertical="center"
                      style={[
                        styles.textPostPreviewContent,
                        {
                          color: textPostStyle.textColor,
                          fontStyle: textPostStyle.fontStyle || DEFAULT_TEXT_POST_STYLE.fontStyle,
                          fontWeight: textPostStyle.fontWeight || DEFAULT_TEXT_POST_STYLE.fontWeight,
                          fontSize: textPostStyle.fontSize || DEFAULT_TEXT_POST_STYLE.fontSize,
                          lineHeight: (textPostStyle.fontSize || DEFAULT_TEXT_POST_STYLE.fontSize!) * 1.5,
                        },
                      ]}
                    />
                  </View>
                </View>

                {/* <Text style={styles.helperText}>
                  Choose a background and text color for how this post will look in the feed.
                </Text> */}

                <View style={styles.textStyleActionsRow}>
                  <Pressable
                    style={styles.textStyleActionButton}
                    onPress={() => setActiveTextStylePopup('font')}>
                    <Text
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.85}
                      style={styles.textStyleActionLabel}>
                      Font
                    </Text>
                    <Text
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.72}
                      style={styles.textStyleActionValue}>
                      {activeFontStyleLabel}
                    </Text>
                  </Pressable>
                  <Pressable
                    style={styles.textStyleActionButton}
                    onPress={() => setActiveTextStylePopup('size')}>
                    <Text
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.85}
                      style={styles.textStyleActionLabel}>
                      Size
                    </Text>
                    <Text
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.8}
                      style={styles.textStyleActionValue}>
                      {activeTextSize}
                    </Text>
                  </Pressable>
                  <Pressable
                    style={styles.textStyleActionButton}
                    onPress={() => setActiveTextStylePopup('textColor')}>
                    <Text
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.75}
                      style={styles.textStyleActionLabel}>
                      Color
                    </Text>
                    <View
                      style={[
                        styles.textStyleActionSwatch,
                        styles.textStyleActionTextSwatch,
                        { backgroundColor: textPostStyle.textColor },
                      ]}
                    />
                  </Pressable>
                  <Pressable
                    style={styles.textStyleActionButton}
                    onPress={() => setActiveTextStylePopup('background')}>
                    <Text
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.85}
                      style={styles.textStyleActionLabel}>
                      Background
                    </Text>
                    <View
                      style={[
                        styles.textStyleActionSwatch,
                        { backgroundColor: textPostStyle.backgroundColor },
                      ]}
                    />
                  </Pressable>
                </View>

                {false ? (
                  <>
                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>Text font style</Text>
                  <View style={styles.fontStyleOptionRow}>
                    {TEXT_POST_FONT_STYLE_OPTIONS.map((option) => {
                      const active = activeTextFontStyleKey === option.key;
                      return (
                        <Pressable
                          key={option.key}
                          onPress={() =>
                            setTextPostStyle((current) => ({
                              ...current,
                              fontStyle: option.fontStyle,
                              fontWeight: option.fontWeight,
                            }))
                          }
                          style={[styles.fontStyleChip, active && styles.fontStyleChipActive]}>
                          <Text
                            style={[
                              styles.fontStyleChipText,
                              active && styles.fontStyleChipTextActive,
                              {
                                fontStyle: option.fontStyle,
                                fontWeight: option.fontWeight,
                              },
                            ]}>
                            {option.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>Text size</Text>
                  <View style={styles.textSizeRow}>
                    <Pressable
                      onPress={() =>
                        setTextPostStyle((current) => ({
                          ...current,
                          fontSize: Math.max(TEXT_SIZE_MIN, (current.fontSize || DEFAULT_TEXT_POST_STYLE.fontSize!) - TEXT_SIZE_STEP),
                        }))
                      }
                      disabled={(textPostStyle.fontSize || DEFAULT_TEXT_POST_STYLE.fontSize!) <= TEXT_SIZE_MIN}
                      style={[
                        styles.textSizeButton,
                        (textPostStyle.fontSize || DEFAULT_TEXT_POST_STYLE.fontSize!) <= TEXT_SIZE_MIN && styles.textSizeButtonDisabled,
                      ]}>
                      <Text style={styles.textSizeButtonLabel}>A−</Text>
                    </Pressable>
                    <Text style={styles.textSizeValue}>
                      {textPostStyle.fontSize || DEFAULT_TEXT_POST_STYLE.fontSize}
                    </Text>
                    <Pressable
                      onPress={() =>
                        setTextPostStyle((current) => ({
                          ...current,
                          fontSize: Math.min(TEXT_SIZE_MAX, (current.fontSize || DEFAULT_TEXT_POST_STYLE.fontSize!) + TEXT_SIZE_STEP),
                        }))
                      }
                      disabled={(textPostStyle.fontSize || DEFAULT_TEXT_POST_STYLE.fontSize!) >= TEXT_SIZE_MAX}
                      style={[
                        styles.textSizeButton,
                        (textPostStyle.fontSize || DEFAULT_TEXT_POST_STYLE.fontSize!) >= TEXT_SIZE_MAX && styles.textSizeButtonDisabled,
                      ]}>
                      <Text style={styles.textSizeButtonLabel}>A+</Text>
                    </Pressable>
                  </View>
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>Background color</Text>
                  <View style={styles.colorOptionRow}>
                    {TEXT_POST_BACKGROUND_OPTIONS.map((color) => {
                      const active = textPostStyle.backgroundColor === color;
                      return (
                        <Pressable
                          key={color}
                          onPress={() => setTextPostStyle((current) => ({ ...current, backgroundColor: color }))}
                          style={[
                            styles.colorSwatch,
                            styles.textPostColorSwatch,
                            { backgroundColor: color },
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
                          onPress={() => setTextPostStyle((current) => ({ ...current, textColor: color }))}
                          style={[
                            styles.colorSwatch,
                            styles.textPostColorSwatch,
                            styles.textColorSwatch,
                            { backgroundColor: color },
                            active && styles.colorSwatchActive,
                          ]}>
                          {active ? <View style={styles.textColorSwatchInner} /> : null}
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
                  </>
                ) : null}
              </>
            ) : (
              <>
                <Pressable style={styles.previewCard} onPress={handleOpenMediaPicker}>
                  {resourceType === 'image' && media.uri.trim() ? (
                    <View style={styles.previewShot}>
                      {renderImagePreview()}
                    </View>
                  ) : resourceType === 'video' && media.uri.trim() ? (
                    <View style={styles.previewShot}>
                      <Image
                        source={{ uri: media.uri.trim() }}
                        style={styles.previewImage}
                        resizeMode="cover"
                      />
                      {isSubmitting && isUploading && (
                        <View style={styles.videoUploadOverlay}>
                          <ActivityIndicator color={Colors.accent.purple} size="small" />
                          <Text style={styles.videoUploadText}>Uploading video...</Text>
                        </View>
                      )}
                    </View>
                  ) : (
                    <LinearGradient
                      colors={['rgba(123,97,255,0.16)', 'rgba(255,107,157,0.12)']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={styles.previewPlaceholder}>
                      <Text style={styles.previewTitle}>
                        {resourceType === 'video' ? 'Select a video' : 'Select media'}
                      </Text>
                      <Text style={styles.previewMeta}>
                        {media.name.trim() || 'Tap here to choose an image or video from your gallery'}
                      </Text>
                    </LinearGradient>
                  )}
                </Pressable>

                {/* <Text style={styles.helperText}>
                  {resourceType === 'image'
                    ? 'Pick one image, preview it with an Instagram-style filter, and the filtered result will be captured before upload when you tap Share.'
                    : 'Pick one video from the camera or gallery. It uploads through your backend right after selection, and the post record is created when you submit.'}
                </Text> */}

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
                ) : resourceType === 'image' && media.uri.trim() ? (
                  <Text style={styles.helperText}>Selected image is ready. The chosen filter will be saved into the shared post.</Text>
                ) : resourceType === 'video' && media.uri.trim() ? (
                  <Text style={styles.helperText}>Selected video is ready. It will upload when you tap Share.</Text>
                ) : null}
              </>
            )}

            {isTextOnlyPost ? (
              <Text style={styles.counterText}>{charCount}/500</Text>
            ) : (
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Caption</Text>
                <TextInput
                  value={caption}
                  onChangeText={setCaption}
                  placeholder="Write a caption..."
                  placeholderTextColor={Colors.text.tertiary}
                  multiline
                  maxLength={500}
                  style={[styles.input, styles.textArea]}
                />
                <Text style={styles.counterText}>{charCount}/500</Text>
              </View>
            )}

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
              <LinearGradient
                colors={Gradients.addButton as unknown as string[]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.submitButtonGradient}>
                {isSubmitting || isUploading ? (
                  <ActivityIndicator color={Colors.white} />
                ) : (
                  <Text style={styles.submitText}>Share</Text>
                )}
              </LinearGradient>
            </Pressable>
          </ScrollView>

          {isTextOnlyPost && activeTextStylePopup ? (
            <View style={styles.popupOverlay}>
              <Pressable
                style={styles.popupBackdrop}
                onPress={() => setActiveTextStylePopup(null)}
              />
              <View style={styles.popupSheet}>
                <View style={styles.popupHandle} />
                <View style={styles.popupHeader}>
                  <Text style={styles.popupTitle}>
                    {activeTextStylePopup === 'font'
                      ? 'Font'
                      : activeTextStylePopup === 'size'
                        ? 'Size'
                        : activeTextStylePopup === 'background'
                          ? 'Background color'
                          : 'Text color'}
                  </Text>
                  <Pressable
                    hitSlop={10}
                    onPress={() => setActiveTextStylePopup(null)}
                    style={styles.popupCloseButton}>
                    <Text style={styles.popupCloseButtonText}>X</Text>
                  </Pressable>
                </View>
                {renderTextStylePopupContent()}
              </View>
            </View>
          ) : null}

          {!isTextOnlyPost && isMediaPickerVisible ? (
            <View style={styles.popupOverlay}>
              <Pressable
                style={styles.popupBackdrop}
                onPress={() => setIsMediaPickerVisible(false)}
              />
              <View style={styles.popupSheet}>
                <View style={styles.popupHandle} />
                <View style={styles.popupHeader}>
                  <Text style={styles.popupTitle}>Select media</Text>
                  <Pressable
                    hitSlop={10}
                    onPress={() => setIsMediaPickerVisible(false)}
                    style={styles.popupCloseButton}>
                    <Text style={styles.popupCloseButtonText}>X</Text>
                  </Pressable>
                </View>
                <View style={styles.mediaPickerActionRow}>
                  <Pressable style={styles.mediaPickerActionCard} onPress={handleOpenVideoPicker}>
                    <View style={styles.mediaPickerActionIconWrap}>
                      <Svg width={24} height={24} viewBox="0 0 24 24">
                        <Rect
                          x="4.5"
                          y="6.5"
                          width="11"
                          height="11"
                          rx="2.5"
                          stroke={Colors.accent.purpleLight}
                          strokeWidth="1.8"
                          fill="none"
                        />
                        <Path
                          d="M11 10.25L13.9 12L11 13.75V10.25Z"
                          fill={Colors.accent.purpleLight}
                        />
                        <Path
                          d="M16.5 10.25L19.5 8.5V15.5L16.5 13.75V10.25Z"
                          stroke={Colors.accent.purpleLight}
                          strokeWidth="1.8"
                          strokeLinejoin="round"
                          fill="none"
                        />
                      </Svg>
                    </View>
                    <Text style={styles.mediaPickerActionTitle}>Video</Text>
                    <Text style={styles.mediaPickerActionMeta}>Capture a video</Text>
                  </Pressable>
                  <Pressable style={styles.mediaPickerActionCard} onPress={handleOpenGallery}>
                    <View style={styles.mediaPickerActionIconWrap}>
                      <Svg width={24} height={24} viewBox="0 0 24 24">
                        <Defs>
                          <SvgLinearGradient id="galleryIconGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                            <Stop offset="0%" stopColor={Gradients.addButton[0]} />
                            <Stop offset="100%" stopColor={Gradients.addButton[1]} />
                          </SvgLinearGradient>
                        </Defs>
                        <Rect
                          x="4.5"
                          y="5.5"
                          width="15"
                          height="13"
                          rx="2.5"
                          stroke="url(#galleryIconGradient)"
                          strokeWidth="1.8"
                          fill="none"
                        />
                        <Path
                          d="M7.5 15L10.2 12.3C10.6 11.9 11.2 11.9 11.6 12.3L13.5 14.2C13.9 14.6 14.5 14.6 14.9 14.2L16.7 12.4C17.1 12 17.7 12 18.1 12.4L19.5 13.8"
                          stroke="url(#galleryIconGradient)"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          fill="none"
                        />
                        <Path
                          d="M9 9.25H9.01"
                          stroke="url(#galleryIconGradient)"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                        />
                      </Svg>
                    </View>
                    <Text style={styles.mediaPickerActionTitle}>Gallery</Text>
                    <Text style={styles.mediaPickerActionMeta}>Images and videos</Text>
                  </Pressable>
                  <Pressable style={styles.mediaPickerActionCard} onPress={handleOpenCamera}>
                    <View style={styles.mediaPickerActionIconWrap}>
                      <Svg width={24} height={24} viewBox="0 0 24 24">
                        <Path
                          d="M4.5 8.5C4.5 7.67 5.17 7 6 7H8.1L9.3 5.5H14.7L15.9 7H18C18.83 7 19.5 7.67 19.5 8.5V17C19.5 17.83 18.83 18.5 18 18.5H6C5.17 18.5 4.5 17.83 4.5 17V8.5Z"
                          stroke={Colors.accent.purpleLight}
                          strokeWidth="1.8"
                          strokeLinejoin="round"
                          fill="none"
                        />
                        <Path
                          d="M12 10C13.38 10 14.5 11.12 14.5 12.5C14.5 13.88 13.38 15 12 15C10.62 15 9.5 13.88 9.5 12.5C9.5 11.12 10.62 10 12 10Z"
                          stroke={Colors.accent.purpleLight}
                          strokeWidth="1.8"
                          fill="none"
                        />
                      </Svg>
                    </View>
                    <Text style={styles.mediaPickerActionTitle}>Camera</Text>
                    <Text style={styles.mediaPickerActionMeta}>Capture a photo</Text>
                  </Pressable>
                </View>
              </View>
            </View>
          ) : null}

          {permissionDialog ? (
            <View style={styles.dialogOverlay}>
              <Pressable
                style={styles.dialogBackdrop}
                onPress={handlePermissionDialogClose}
              />
              <View style={styles.dialogCard}>
                <View style={styles.dialogAccent} />
                <Text style={styles.dialogTitle}>{permissionDialog.title}</Text>
                <Text style={styles.dialogMessage}>{permissionDialog.message}</Text>
                <View style={styles.dialogButtonRow}>
                  <Pressable
                    onPress={handlePermissionDialogClose}
                    style={[styles.dialogButton, styles.dialogButtonSecondary]}>
                    <View style={styles.dialogButtonSecondaryFill}>
                      <Text style={styles.dialogButtonSecondaryText}>Cancel</Text>
                    </View>
                  </Pressable>
                  <Pressable
                    onPress={handleAllowPermission}
                    style={styles.dialogButton}>
                    <LinearGradient
                      colors={Gradients.addButton as unknown as string[]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={styles.dialogButtonGradient}>
                      <Text style={styles.dialogButtonText}>Allow</Text>
                    </LinearGradient>
                  </Pressable>
                </View>
              </View>
            </View>
          ) : null}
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
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '92%',
    flexShrink: 1,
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
    color: Colors.accent.purpleLight,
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
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.glass.surface,
    borderWidth: 1,
    borderColor: Colors.glass.border,
  },
  closeButtonText: {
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
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentLabel: {
    color: Colors.text.secondary,
    fontSize: 14,
    fontWeight: '700',
  },
  segmentIconLabelWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  segmentLabelImage: {
    fontSize: 11,
  },
  segmentLabelActive: {
    color: Gradients.addButton[0],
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
  videoUploadOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.45)',
    gap: 8,
  },
  videoUploadText: {
    color: Colors.text.primary,
    fontSize: 13,
    fontWeight: '600',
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
    minHeight: 180,
    gap: 10,
  },
  textPreviewHelper: {
    fontSize: 12,
    fontWeight: '600',
    opacity: 0.8,
    textAlign: 'center',
  },
  textPostPreviewContent: {
    width: '100%',
    minHeight: 96,
    fontSize: 28,
    fontWeight: '700',
    lineHeight: 38,
    textAlign: 'center',
  },
  helperText: {
    color: Colors.text.tertiary,
    fontSize: 13,
    lineHeight: 19,
  },
  fieldGroup: {
    gap: 8,
  },
  textStyleActionsRow: {
    flexDirection: 'row',
    flexWrap: 'nowrap',
    gap: 8,
    alignItems: 'stretch',
  },
  textStyleActionButton: {
    flex: 1,
    minWidth: 0,
    minHeight: 56,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.glass.border,
    backgroundColor: Colors.glass.surface,
    paddingHorizontal: 10,
    paddingVertical: 9,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  textStyleActionLabel: {
    color: Colors.text.primary,
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
    width: '100%',
  },
  textStyleActionValue: {
    color: Colors.text.secondary,
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
    width: '100%',
  },
  textStyleActionSwatch: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  textStyleActionTextSwatch: {
    borderColor: 'rgba(255,255,255,0.3)',
  },
  colorOptionRow: {
    flexDirection: 'row',
    gap: COLOR_SWATCH_GAP,
  },
  popupColorGrid: {
    flexDirection: 'row',
    flexWrap: 'nowrap',
    gap: COLOR_SWATCH_GAP,
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
  },
  colorPickerPanel: {
    width: '100%',
    maxWidth: COLOR_PICKER_PANEL_SIZE,
    aspectRatio: 1,
    alignSelf: 'center',
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#FF0000',
  },
  colorPickerBaseLayer: {
    ...StyleSheet.absoluteFill,
  },
  colorPickerWhiteOverlay: {
    ...StyleSheet.absoluteFill,
  },
  colorPickerBlackOverlay: {
    ...StyleSheet.absoluteFill,
  },
  colorPickerThumb: {
    position: 'absolute',
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: Colors.white,
    backgroundColor: 'transparent',
    shadowColor: '#000000',
    shadowOpacity: 0.2,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  hueSliderTrack: {
    width: '100%',
    maxWidth: COLOR_PICKER_PANEL_SIZE,
    height: HUE_SLIDER_HEIGHT,
    alignSelf: 'center',
    borderRadius: HUE_SLIDER_HEIGHT / 2,
    overflow: 'hidden',
    marginTop: 4,
  },
  hueSliderGradient: {
    width: '100%',
    height: '100%',
  },
  hueSliderThumb: {
    position: 'absolute',
    top: -1,
    width: 20,
    height: HUE_SLIDER_HEIGHT + 2,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: Colors.white,
    backgroundColor: 'transparent',
  },
  colorPickerFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  colorPickerPreviewSwatch: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.glass.borderBright,
    backgroundColor: Colors.bg.tertiary,
  },
  colorPickerHexInput: {
    flex: 1,
    minHeight: 48,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.glass.border,
    backgroundColor: Colors.glass.surface,
    color: Colors.text.primary,
    paddingHorizontal: 14,
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  fontStyleOptionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  textSizeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },
  textSizePopupContent: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  textSizeButton: {
    minHeight: 40,
    paddingHorizontal: 16,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: Colors.glass.border,
    backgroundColor: Colors.glass.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textSizeButtonDisabled: {
    opacity: 0.35,
  },
  textSizeButtonLabel: {
    color: Colors.text.primary,
    fontSize: 14,
    fontWeight: '700',
  },
  textSizeValue: {
    color: Colors.text.secondary,
    fontSize: 14,
    fontWeight: '600',
    minWidth: 28,
    textAlign: 'center',
  },
  fontStyleChip: {
    minHeight: 40,
    paddingHorizontal: 16,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: Colors.glass.border,
    backgroundColor: Colors.glass.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fontStyleChipActive: {
    borderColor: Colors.accent.purpleLight,
    backgroundColor: 'rgba(123,97,255,0.18)',
  },
  fontStyleChipText: {
    color: Colors.text.secondary,
    fontSize: 13,
  },
  fontStyleChipTextActive: {
    color: Colors.text.primary,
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
  textPostColorSwatch: {
    width: COLOR_SWATCH_SIZE,
    height: COLOR_SWATCH_SIZE,
    borderRadius: COLOR_SWATCH_SIZE / 2,
  },
  resetColorSwatch: {
    backgroundColor: Colors.glass.surface,
    borderColor: Colors.glass.borderBright,
  },
  resetColorSwatchText: {
    color: Colors.text.primary,
    fontSize: 12,
    fontWeight: '800',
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
  popupOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    justifyContent: 'flex-end',
  },
  popupBackdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(0,0,0,0.36)',
  },
  popupSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderColor: Colors.glass.borderBright,
    backgroundColor: Colors.bg.secondary,
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 24,
    gap: 14,
  },
  popupHandle: {
    alignSelf: 'center',
    width: 38,
    height: 4,
    borderRadius: 999,
    backgroundColor: Colors.glass.borderBright,
  },
  popupHeader: {
    position: 'relative',
    minHeight: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  popupTitle: {
    color: Colors.text.primary,
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
  },
  popupLabel: {
    color: Colors.text.secondary,
    fontSize: 13,
    fontWeight: '600',
  },
  mediaPickerActionRow: {
    flexDirection: 'row',
    gap: 12,
  },
  mediaPickerActionCard: {
    flex: 1,
    minHeight: 132,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.glass.borderBright,
    backgroundColor: Colors.glass.surface,
    paddingHorizontal: 14,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  mediaPickerActionIconWrap: {
    width: 46,
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: Colors.glass.border,
  },
  mediaPickerActionTitle: {
    color: Colors.text.primary,
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  mediaPickerActionMeta: {
    color: Colors.text.secondary,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
  },
  popupCloseButton: {
    position: 'absolute',
    right: 0,
    top: 0,
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.glass.surface,
    borderWidth: 1,
    borderColor: Colors.glass.border,
  },
  popupCloseButtonText: {
    color: Colors.text.secondary,
    fontSize: 14,
    fontWeight: '700',
  },
  dialogOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  dialogBackdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  dialogCard: {
    width: '100%',
    maxWidth: 380,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: Colors.glass.borderBright,
    backgroundColor: Colors.bg.secondary,
    paddingHorizontal: 22,
    paddingTop: 18,
    paddingBottom: 20,
    gap: 14,
  },
  dialogAccent: {
    width: 48,
    height: 5,
    borderRadius: 999,
    alignSelf: 'center',
    backgroundColor: Colors.glass.borderBright,
    marginBottom: 4,
  },
  dialogTitle: {
    color: Colors.text.primary,
    fontSize: 24,
    fontWeight: '800',
  },
  dialogMessage: {
    color: Colors.text.secondary,
    fontSize: 16,
    lineHeight: 24,
  },
  dialogButton: {
    flex: 1,
    borderRadius: 16,
    overflow: 'hidden',
    marginTop: 6,
  },
  dialogButtonRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 6,
  },
  dialogButtonSecondary: {
    borderWidth: 1,
    borderColor: Colors.glass.border,
    backgroundColor: Colors.glass.surface,
  },
  dialogButtonSecondaryFill: {
    minHeight: 44,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dialogButtonGradient: {
    minHeight: 44,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dialogButtonSecondaryText: {
    color: Colors.text.secondary,
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  dialogButtonText: {
    color: Colors.white,
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.3,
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
    marginTop: 6,
    overflow: 'hidden',
  },
  submitButtonDisabled: {
    opacity: 0.55,
  },
  submitButtonGradient: {
    minHeight: 54,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitText: {
    color: Colors.white,
    fontSize: 15,
    fontWeight: '700',
  },
});
