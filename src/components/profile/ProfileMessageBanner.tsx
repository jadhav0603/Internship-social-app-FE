import React from 'react';
import {Pressable, Text, View} from 'react-native';
import {profileMessageBannerStyles as styles} from './ProfileMessageBanner.style';

type ProfileMessageBannerProps = {
  message: string;
  onDismiss: () => void;
};

export const ProfileMessageBanner: React.FC<ProfileMessageBannerProps> = ({
  message,
  onDismiss,
}) => {
  return (
    <View style={styles.messageBanner}>
      <Text style={styles.messageText}>{message}</Text>
      <Pressable onPress={onDismiss}>
        <Text style={styles.messageAction}>Dismiss</Text>
      </Pressable>
    </View>
  );
};
