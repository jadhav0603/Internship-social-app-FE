import React, {useState} from 'react';
import {
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {DynamicBackground} from '../../components/feed/DynamicBackground';
import {SettingsHeader} from '../../components/settings/SettingsHeader';
import {settingsStyles} from '../../styles/settingsStyles';
import {changePassword} from '../../services/settingsService';
import {SettingsStackParamList} from '../../navigation/SettingsNavigator';

type Props = NativeStackScreenProps<SettingsStackParamList, 'ChangePassword'>;

export const ChangePasswordScreen: React.FC<Props> = ({navigation}) => {
  const insets = useSafeAreaInsets();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  const handleUpdatePassword = async () => {
    setSaving(true);
    setStatus('');
    setError('');

    try {
      await changePassword(currentPassword, newPassword, confirmPassword);
      setStatus('Password updated successfully.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (passwordError: unknown) {
      const message = passwordError instanceof Error ? passwordError.message : 'Could not update password.';
      setError(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={settingsStyles.root}>
      <DynamicBackground />
      <View style={{paddingTop: insets.top}}>
        <SettingsHeader
          title="Change Password"
          subtitle="Use a strong password with at least 8 characters"
          showBackButton
          onBackPress={navigation.goBack}
        />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={settingsStyles.formWrap}>
        <View>
          <Text style={settingsStyles.inputLabel}>Current Password</Text>
          <TextInput
            value={currentPassword}
            onChangeText={setCurrentPassword}
            style={settingsStyles.textInput}
            secureTextEntry
            placeholder="Current password"
            placeholderTextColor="rgba(255,255,255,0.35)"
          />
        </View>

        <View>
          <Text style={settingsStyles.inputLabel}>New Password</Text>
          <TextInput
            value={newPassword}
            onChangeText={setNewPassword}
            style={settingsStyles.textInput}
            secureTextEntry
            placeholder="New password"
            placeholderTextColor="rgba(255,255,255,0.35)"
          />
        </View>

        <View>
          <Text style={settingsStyles.inputLabel}>Confirm Password</Text>
          <TextInput
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            style={settingsStyles.textInput}
            secureTextEntry
            placeholder="Confirm new password"
            placeholderTextColor="rgba(255,255,255,0.35)"
          />
        </View>

        <Pressable
          onPress={handleUpdatePassword}
          disabled={saving}
          style={settingsStyles.actionButton}>
          <Text style={settingsStyles.actionButtonText}>
            {saving ? 'Updating...' : 'Update Password'}
          </Text>
        </Pressable>

        {status ? <Text style={settingsStyles.statusText}>{status}</Text> : null}
        {error ? <Text style={[settingsStyles.statusText, settingsStyles.statusError]}>{error}</Text> : null}
      </ScrollView>
    </View>
  );
};
