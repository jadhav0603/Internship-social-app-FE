import {useNavigation, useRoute, type RouteProp} from '@react-navigation/native';
import {type NativeStackNavigationProp} from '@react-navigation/native-stack';
import LinearGradient from 'react-native-linear-gradient';
import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  ActivityIndicator,
  Pressable,
  SafeAreaView,
  StatusBar,
  Text,
  View,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {type RootStackParamList} from '../../navigation/RootNavigator';
import {
  cropImage,
  isCropCancelledError,
} from '../../services/imageCropper';
import {
  getImageCropRequest,
  resolveImageCropRequest,
} from '../../services/imageCropRequests';
import {Colors} from '../../theme';
import {cropImageScreenStyles as styles} from './CropImageScreen.style';

type CropImageNavigationProp = NativeStackNavigationProp<
  RootStackParamList,
  'CropImage'
>;
type CropImageRouteProp = RouteProp<RootStackParamList, 'CropImage'>;

export const CropImageScreen: React.FC = () => {
  const navigation = useNavigation<CropImageNavigationProp>();
  const route = useRoute<CropImageRouteProp>();
  const insets = useSafeAreaInsets();
  const [message, setMessage] = useState<string | null>(null);
  const [launchAttempt, setLaunchAttempt] = useState(0);
  const [showFallbackUi, setShowFallbackUi] = useState(false);
  const handledRef = useRef(false);
  const requestId = route.params.requestId;
  const request = useMemo(() => getImageCropRequest(requestId), [requestId]);

  const closeWithResult = useCallback(
    (result: Parameters<typeof resolveImageCropRequest>[1]) => {
      if (handledRef.current) {
        return;
      }

      handledRef.current = true;
      setShowFallbackUi(false);
      resolveImageCropRequest(requestId, result);
      navigation.goBack();
    },
    [navigation, requestId],
  );

  const openCropper = useCallback(async () => {
    if (!request || handledRef.current) {
      return;
    }

    setMessage(null);
    setShowFallbackUi(false);

    try {
      const croppedAsset = await cropImage(request.asset, request.target);
      closeWithResult(croppedAsset);
    } catch (error) {
      if (isCropCancelledError(error)) {
        closeWithResult(null);
        return;
      }

      setMessage(
        error instanceof Error
          ? error.message
          : 'Unable to open the image cropper right now.',
      );
    }
  }, [closeWithResult, request]);

  useEffect(() => {
    if (message || !request) {
      setShowFallbackUi(true);
      return;
    }

    const fallbackTimeout = setTimeout(() => {
      setShowFallbackUi(true);
    }, 320);

    return () => {
      clearTimeout(fallbackTimeout);
    };
  }, [launchAttempt, message, request]);

  useEffect(() => {
    if (!request) {
      setMessage('This crop request is no longer available.');
      return;
    }

    void openCropper();
  }, [launchAttempt, openCropper, request]);

  useEffect(() => {
    return () => {
      if (!handledRef.current) {
        resolveImageCropRequest(requestId, null);
      }
    };
  }, [requestId]);

  const handleBack = useCallback(() => {
    closeWithResult(null);
  }, [closeWithResult]);

  const targetLabel = request?.target === 'cover' ? 'cover photo' : 'profile photo';
  const previewFrameStyle = request?.target === 'cover' ? styles.cropPreviewFrameCover : null;
  const previewGlowStyle = request?.target === 'cover' ? styles.previewGlowCover : null;

  if (!showFallbackUi && !message) {
    return (
      <SafeAreaView style={styles.transparentScreen}>
        <StatusBar translucent backgroundColor="transparent" barStyle="light-content" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar translucent backgroundColor="transparent" barStyle="light-content" />
      <LinearGradient
        colors={['rgba(13,13,15,0.16)', 'rgba(13,13,15,0.68)', 'rgba(13,13,15,0.94)']}
        style={styles.absoluteFill}
        pointerEvents="none"
      />

      <View style={[styles.header, {paddingTop: insets.top}]}>
        <Pressable style={styles.headerButton} onPress={handleBack}>
          <Text style={styles.headerButtonText}>Back</Text>
        </Pressable>
        <Text style={styles.headerTitle}>Crop Image</Text>
        <View style={styles.headerSpacer} />
      </View>

      <View style={styles.content}>
        <View style={styles.statusCard}>
          <View style={[styles.cropPreviewFrame, previewFrameStyle]}>
            <View style={[styles.previewGlow, previewGlowStyle]} />
          </View>

          <Text style={styles.title}>
            {message ? 'Crop editor unavailable' : `Preparing ${targetLabel}`}
          </Text>
          <Text style={styles.body}>
            {message ||
              (request?.target === 'cover'
                ? 'A landscape crop editor will open so only the selected banner area gets uploaded.'
                : 'A square crop editor will open so only the selected profile image area gets uploaded.')}
          </Text>

          {message ? (
            <Pressable
              style={styles.retryButton}
              onPress={() => setLaunchAttempt(current => current + 1)}>
              <Text style={styles.retryButtonText}>Try Again</Text>
            </Pressable>
          ) : (
            <ActivityIndicator
              style={{marginTop: 24}}
              color={Colors.accent.purple}
              size="large"
            />
          )}
        </View>
      </View>
    </SafeAreaView>
  );
};
