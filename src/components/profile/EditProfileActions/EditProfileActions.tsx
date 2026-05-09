import React from 'react';
import {ActivityIndicator, Pressable, Text, View} from 'react-native';
import {Colors} from '../../../theme';
import {ProfileMessageBanner} from '../ProfileMessageBanner';
import {editProfileActionsStyles as styles} from './EditProfileActions.style';

type EditProfileActionsProps = {
  saving: boolean;
  disabled: boolean;
  message: string | null;
  onSave: () => void;
  onDismissMessage: () => void;
};

export const EditProfileActions: React.FC<EditProfileActionsProps> = ({
  saving,
  disabled,
  message,
  onSave,
  onDismissMessage,
}) => {
  return (
    <View style={styles.container}>
      {message ? <ProfileMessageBanner message={message} onDismiss={onDismissMessage} /> : null}
      <Pressable
        style={[styles.saveButton, disabled ? styles.saveButtonDisabled : null]}
        onPress={onSave}
        disabled={disabled}>
        {saving ? (
          <ActivityIndicator color={Colors.text.primary} />
        ) : (
          <Text style={styles.saveButtonText}>Save changes</Text>
        )}
      </Pressable>
    </View>
  );
};
