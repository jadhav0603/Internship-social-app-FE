import {Platform} from 'react-native';

export type CropTarget = 'avatar' | 'cover';

export type CropImageAsset = {
  uri: string;
  type: string;
  name: string;
  width?: number;
  height?: number;
  fileSize?: number;
  cleanupUri?: string;
};

type NativeCropperResult = {
  path: string;
  mime?: string;
  width?: number;
  height?: number;
  size?: number;
};

type NativeCropperModule = {
  openCropper: (options: Record<string, unknown>) => Promise<NativeCropperResult>;
  cleanSingle: (path: string) => Promise<void>;
};

const PROFILE_CROP_SIZE = 1080;
const COVER_CROP_WIDTH = 1600;
const COVER_CROP_HEIGHT = 900;

const getImageCropper = (): NativeCropperModule => {
  try {
    const cropperModule = require('react-native-image-crop-picker') as
      | NativeCropperModule
      | undefined;

    if (!cropperModule?.openCropper) {
      throw new Error('Image cropper module is unavailable.');
    }

    return cropperModule;
  } catch {
    throw new Error(
      'Image cropping is not available in this build. Install the native cropper dependency and rebuild the app.',
    );
  }
};

const getCropperInputPath = (uri: string) => {
  if (Platform.OS === 'ios' && uri.startsWith('file://')) {
    return uri.replace('file://', '');
  }

  return uri;
};

const getUploadUri = (path: string) => {
  if (path.startsWith('content://') || path.startsWith('file://')) {
    return path;
  }

  return Platform.OS === 'ios' ? `file://${path}` : path;
};

const getCleanupPath = (uri: string) =>
  uri.startsWith('file://') ? uri.replace('file://', '') : uri;

const getFileExtension = (mimeType: string) => {
  if (mimeType.includes('png')) {
    return 'png';
  }

  if (mimeType.includes('webp')) {
    return 'webp';
  }

  return 'jpg';
};

const createCropFileName = (target: CropTarget, mimeType: string) =>
  `${target}-${Date.now()}.${getFileExtension(mimeType)}`;

export const isCropCancelledError = (error: unknown) => {
  const maybeCode =
    typeof error === 'object' && error && 'code' in error ? String(error.code) : '';
  const maybeMessage =
    typeof error === 'object' && error && 'message' in error
      ? String(error.message)
      : '';

  const normalized = `${maybeCode} ${maybeMessage}`.toLowerCase();

  return normalized.includes('cancel');
};

export const cropImage = async (
  asset: Pick<CropImageAsset, 'uri' | 'type' | 'name'>,
  target: CropTarget,
): Promise<CropImageAsset> => {
  const cropper = getImageCropper();
  const isAvatarCrop = target === 'avatar';
  const mimeType = asset.type || 'image/jpeg';
  const cropped = await cropper.openCropper({
    path: getCropperInputPath(asset.uri),
    width: isAvatarCrop ? PROFILE_CROP_SIZE : COVER_CROP_WIDTH,
    height: isAvatarCrop ? PROFILE_CROP_SIZE : COVER_CROP_HEIGHT,
    cropping: true,
    // Allow dragging edges/corners to resize the crop frame while
    // preserving the active target ratio from width/height.
    freeStyleCropEnabled: true,
    cropperCircleOverlay: isAvatarCrop,
    showCropGuidelines: true,
    enableRotationGesture: true,
    compressImageQuality: isAvatarCrop ? 0.92 : 0.95,
    forceJpg: mimeType !== 'image/png' && mimeType !== 'image/webp',
    mediaType: 'photo',
    cropperToolbarTitle: isAvatarCrop ? 'Crop profile photo' : 'Crop cover photo',
    avoidEmptySpaceAroundImage: true,
  });

  const outputMimeType = cropped.mime || mimeType || 'image/jpeg';
  const outputUri = getUploadUri(cropped.path);

  return {
    uri: outputUri,
    type: outputMimeType,
    name: createCropFileName(target, outputMimeType),
    width: cropped.width,
    height: cropped.height,
    fileSize: cropped.size,
    cleanupUri: outputUri,
  };
};

export const cleanupCroppedImage = async (uri?: string | null) => {
  if (!uri) {
    return;
  }

  try {
    const cropper = getImageCropper();
    await cropper.cleanSingle(getCleanupPath(uri));
  } catch {
    // Best-effort temp cleanup only.
  }
};
