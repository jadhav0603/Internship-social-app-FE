import {NativeModules, TurboModuleRegistry} from 'react-native';
import type {TurboModule} from 'react-native';
import type {
  Asset,
  CameraOptions,
  ImageLibraryOptions,
  ImagePickerResponse,
} from 'react-native-image-picker';

interface ImagePickerNativeModule extends TurboModule {
  launchCamera: (
    options: CameraOptions & ImageLibraryOptions,
    callback: (response: ImagePickerResponse) => void,
  ) => void;
  launchImageLibrary: (
    options: CameraOptions & ImageLibraryOptions,
    callback: (response: ImagePickerResponse) => void,
  ) => void;
}

const DEFAULT_OPTIONS: CameraOptions & ImageLibraryOptions = {
  mediaType: 'photo',
  restrictMimeTypes: [],
  videoQuality: 'high',
  quality: 1,
  maxWidth: 0,
  maxHeight: 0,
  includeBase64: false,
  cameraType: 'back',
  selectionLimit: 1,
  saveToPhotos: false,
  durationLimit: 0,
  includeExtra: false,
  presentationStyle: 'pageSheet',
  assetRepresentationMode: 'auto',
};

const getNativeImagePicker = (): ImagePickerNativeModule => {
  const turboModule = TurboModuleRegistry.get('ImagePicker') as
    | ImagePickerNativeModule
    | undefined;
  const bridgedModule = NativeModules.ImagePicker as ImagePickerNativeModule | undefined;
  const nativeModule = turboModule || bridgedModule;

  if (!nativeModule) {
    throw new Error(
      'Image picker is not available in this build. Rebuild the app after native changes and try again.',
    );
  }

  return nativeModule;
};

const callNativePicker = (
  method: 'launchCamera' | 'launchImageLibrary',
  options: CameraOptions | ImageLibraryOptions,
) =>
  new Promise<ImagePickerResponse>((resolve, reject) => {
    try {
      const nativeModule = getNativeImagePicker();
      nativeModule[method](
        {...DEFAULT_OPTIONS, ...options},
        (response: ImagePickerResponse) => resolve(response),
      );
    } catch (error) {
      reject(error);
    }
  });

export const launchCamera = (options: CameraOptions) =>
  callNativePicker('launchCamera', options);

export const launchImageLibrary = (options: ImageLibraryOptions) =>
  callNativePicker('launchImageLibrary', options);

export type {Asset, CameraOptions, ImageLibraryOptions, ImagePickerResponse};
