import React, {useEffect, useState} from 'react';
import {
  Pressable,
  ScrollView,
  StatusBar,
  Text,
  TextInput,
  View,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {SettingsHeader} from '../../components/settings/SettingsHeader';
import {useTheme} from '../../context/ThemeContext';
import {useSettingsStyles} from '../../styles/settingsStyles';
import {loadSettings, saveProfile} from '../../services/settingsService';
import {SettingsStackParamList} from '../../navigation/SettingsNavigator';
import {Colors} from '../../theme';

type Props = NativeStackScreenProps<SettingsStackParamList, 'EditProfile'>;

export const EditProfileScreen: React.FC<Props> = ({navigation}) => {
  const insets = useSafeAreaInsets();
  const settingsStyles = useSettingsStyles();
  const {isDarkMode} = useTheme();
  const [displayName, setDisplayName] = useState('');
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
      await saveProfile({displayName, bio});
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
      <StatusBar
        translucent
        barStyle={isDarkMode ? 'light-content' : 'dark-content'}
        backgroundColor="transparent"
      />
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
            placeholderTextColor={Colors.text.tertiary}
          />
        </View>

        <View>
          <Text style={settingsStyles.inputLabel}>Bio</Text>
          <TextInput
            value={bio}
            onChangeText={setBio}
            style={[settingsStyles.textInput, settingsStyles.textInputMulti]}
            placeholder="Tell people a little about yourself"
            placeholderTextColor={Colors.text.tertiary}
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
