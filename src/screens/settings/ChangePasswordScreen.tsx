import React, {useEffect, useState} from 'react';
import {
  Pressable,
  ScrollView,
  StatusBar,
  Text,
  TextInput,
  View,
} from 'react-native';
import auth from '@react-native-firebase/auth';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {SettingsHeader} from '../../components/settings/SettingsHeader';
import {useTheme} from '../../context/ThemeContext';
import {useSettingsStyles} from '../../styles/settingsStyles';
import {changePassword, createPasswordForGoogle} from '../../services/settingsService';
import {reauthenticateCurrentUserForSensitiveAction} from '../../services/firebaseAuth';
import {SettingsStackParamList} from '../../navigation/SettingsNavigator';
import {Colors} from '../../theme';

type Props = NativeStackScreenProps<SettingsStackParamList, 'ChangePassword'>;

export const ChangePasswordScreen: React.FC<Props> = ({navigation}) => {
  const insets = useSafeAreaInsets();
  const settingsStyles = useSettingsStyles();
  const {isDarkMode} = useTheme();
  const [isGooglePasswordFlow, setIsGooglePasswordFlow] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;

    const detectPasswordMode = async () => {
      const currentUser = auth().currentUser;
      if (!currentUser) {
        if (mounted) {
          setIsGooglePasswordFlow(false);
        }
        return;
      }

      const providers = currentUser.providerData?.map(provider => provider.providerId) || [];
      const hasGoogleProvider = providers.includes('google.com');
      const hasPasswordProvider = providers.includes('password');

      try {
        const idTokenResult = await currentUser.getIdTokenResult();
        const tokenProvider = (idTokenResult.claims as {firebase?: {sign_in_provider?: string}}).firebase
          ?.sign_in_provider;
        const isGoogleSession = tokenProvider === 'google.com' || tokenProvider === 'google';
        const isGoogleWithoutPassword = !hasPasswordProvider && (hasGoogleProvider || isGoogleSession);

        if (mounted) {
          setIsGooglePasswordFlow(isGoogleWithoutPassword);
        }
      } catch {
        if (mounted) {
          setIsGooglePasswordFlow(hasGoogleProvider && !hasPasswordProvider);
        }
      }
    };

    void detectPasswordMode();
    return () => {
      mounted = false;
    };
  }, []);

  const handleUpdatePassword = async () => {
    setSaving(true);
    setStatus('');
    setError('');

    try {
      if (isGooglePasswordFlow) {
        await reauthenticateCurrentUserForSensitiveAction();
        await createPasswordForGoogle(newPassword, confirmPassword);
        setStatus('Password created successfully. You can now login with Google or password.');
        setIsGooglePasswordFlow(false);
      } else {
        await reauthenticateCurrentUserForSensitiveAction(currentPassword);
        await changePassword(currentPassword, newPassword, confirmPassword);
        setStatus('Password updated successfully.');
      }

      if (!isGooglePasswordFlow) {
        setCurrentPassword('');
      }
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
      <StatusBar
        translucent
        barStyle={isDarkMode ? 'light-content' : 'dark-content'}
        backgroundColor="transparent"
      />
      <View style={{paddingTop: insets.top}}>
        <SettingsHeader
          title={isGooglePasswordFlow ? 'Create Password' : 'Change Password'}
          subtitle={
            isGooglePasswordFlow
              ? 'Set a password so you can sign in with Google or email/password'
              : 'Use a strong password with at least 8 characters'
          }
          showBackButton
          onBackPress={navigation.goBack}
        />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={settingsStyles.formWrap}>
        {isGooglePasswordFlow ? (
          <Text style={settingsStyles.statusText}>
            You are logged in using Google account. Create a password to login with email and password too.
          </Text>
        ) : null}

        {!isGooglePasswordFlow ? (
          <View>
            <Text style={settingsStyles.inputLabel}>Current Password</Text>
            <TextInput
              value={currentPassword}
              onChangeText={setCurrentPassword}
              style={settingsStyles.textInput}
              secureTextEntry
              placeholder="Current password"
              placeholderTextColor={Colors.text.tertiary}
            />
          </View>
        ) : null}

        <View>
          <Text style={settingsStyles.inputLabel}>{isGooglePasswordFlow ? 'Create Password' : 'New Password'}</Text>
          <TextInput
            value={newPassword}
            onChangeText={setNewPassword}
            style={settingsStyles.textInput}
            secureTextEntry
            placeholder={isGooglePasswordFlow ? 'Create password' : 'New password'}
            placeholderTextColor={Colors.text.tertiary}
          />
        </View>

        <View>
          <Text style={settingsStyles.inputLabel}>
            {isGooglePasswordFlow ? 'Confirm Password' : 'Confirm New Password'}
          </Text>
          <TextInput
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            style={settingsStyles.textInput}
            secureTextEntry
            placeholder="Confirm new password"
            placeholderTextColor={Colors.text.tertiary}
          />
        </View>

        <Pressable
          onPress={handleUpdatePassword}
          disabled={saving}
          style={settingsStyles.actionButton}>
          <Text style={settingsStyles.actionButtonText}>
            {saving ? 'Saving...' : isGooglePasswordFlow ? 'Create Password' : 'Update Password'}
          </Text>
        </Pressable>

        {status ? <Text style={settingsStyles.statusText}>{status}</Text> : null}
        {error ? <Text style={[settingsStyles.statusText, settingsStyles.statusError]}>{error}</Text> : null}
      </ScrollView>
    </View>
  );
};
