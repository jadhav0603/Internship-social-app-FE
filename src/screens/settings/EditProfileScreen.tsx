import React, {useEffect, useState} from 'react';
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
import {loadSettings, saveProfile} from '../../services/settingsService';
import {SettingsStackParamList} from '../../navigation/SettingsNavigator';

type Props = NativeStackScreenProps<SettingsStackParamList, 'EditProfile'>;

export const EditProfileScreen: React.FC<Props> = ({navigation}) => {
  const insets = useSafeAreaInsets();
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [bio, setBio] = useState('');
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;

    const hydrate = async () => {
      try {
        const settings = await loadSettings();
        if (!mounted) {
          return;
        }
        setDisplayName(settings.displayName);
        setEmail(settings.email);
        setBio(settings.bio);
      } catch {
        if (mounted) {
          setError('Could not load profile settings.');
        }
      }
    };

    void hydrate();
    return () => {
      mounted = false;
    };
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setStatus('');
    setError('');
    try {
      await saveProfile({displayName, email, bio});
      setStatus('Profile settings saved.');
    } catch (saveError: unknown) {
      const message = saveError instanceof Error ? saveError.message : 'Could not save profile settings.';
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
          title="Edit Profile"
          subtitle="Update your public profile details"
          showBackButton
          onBackPress={navigation.goBack}
        />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={settingsStyles.formWrap}>
        <View>
          <Text style={settingsStyles.inputLabel}>Display Name</Text>
          <TextInput
            value={displayName}
            onChangeText={setDisplayName}
            style={settingsStyles.textInput}
            placeholder="Your name"
            placeholderTextColor="rgba(255,255,255,0.35)"
          />
        </View>

        <View>
          <Text style={settingsStyles.inputLabel}>Email</Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            style={settingsStyles.textInput}
            placeholder="you@example.com"
            placeholderTextColor="rgba(255,255,255,0.35)"
            keyboardType="email-address"
            autoCapitalize="none"
          />
        </View>

        <View>
          <Text style={settingsStyles.inputLabel}>Bio</Text>
          <TextInput
            value={bio}
            onChangeText={setBio}
            style={[settingsStyles.textInput, settingsStyles.textInputMulti]}
            placeholder="Tell people a little about yourself"
            placeholderTextColor="rgba(255,255,255,0.35)"
            multiline
            numberOfLines={4}
          />
        </View>

        <Pressable
          onPress={handleSave}
          disabled={saving}
          style={settingsStyles.actionButton}>
          <Text style={settingsStyles.actionButtonText}>
            {saving ? 'Saving...' : 'Save Changes'}
          </Text>
        </Pressable>

        {status ? <Text style={settingsStyles.statusText}>{status}</Text> : null}
        {error ? <Text style={[settingsStyles.statusText, settingsStyles.statusError]}>{error}</Text> : null}
      </ScrollView>
    </View>
  );
};
