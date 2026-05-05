import {PermissionsAndroid, Platform} from 'react-native';
import messaging, {AuthorizationStatus} from '@react-native-firebase/messaging';

const requestAndroidNotificationPermission = async () => {
  if (Platform.OS !== 'android' || Platform.Version < 33) {
    return true;
  }

  const permission = PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS;
  if (!permission) {
    return true;
  }

  const result = await PermissionsAndroid.request(permission);
  return result === PermissionsAndroid.RESULTS.GRANTED;
};

const requestMessagingPermission = async () => {
  if (Platform.OS === 'ios') {
    const status = await messaging().requestPermission();
    return (
      status === AuthorizationStatus.AUTHORIZED ||
      status === AuthorizationStatus.PROVISIONAL
    );
  }

  return requestAndroidNotificationPermission();
};

export const getFcmToken = async () => {
  const permissionGranted = await requestMessagingPermission();

  if (!permissionGranted) {
    return '';
  }

  await messaging().registerDeviceForRemoteMessages();
  return messaging().getToken();
};

export const subscribeToFcmTokenRefresh = (
  listener: (token: string) => void,
) => messaging().onTokenRefresh(listener);
