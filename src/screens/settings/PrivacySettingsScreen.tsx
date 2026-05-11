import React, {useEffect, useState} from 'react';
import {Pressable, ScrollView, Text, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import LinearGradient from 'react-native-linear-gradient';
import {DynamicBackground} from '../../components/feed/DynamicBackground';
import {SettingsHeader} from '../../components/settings/SettingsHeader';
import {ThemeToggle} from '../../components/settings/ThemeToggle';
import {settingsStyles} from '../../styles/settingsStyles';
import {
  loadSettings,
  PrivacySettings,
  savePrivacySettings,
} from '../../services/settingsService';
import {SettingsStackParamList} from '../../navigation/SettingsNavigator';

type Props = NativeStackScreenProps<SettingsStackParamList, 'PrivacySettings'>;

type PrivacyRowConfig = {
  key: keyof PrivacySettings;
  title: string;
  subtitle: string;
};

const PRIVACY_ROWS: PrivacyRowConfig[] = [
  {
    key: 'privateAccount',
    title: 'Private Account',
    subtitle: 'Only approved followers can see your posts.',
  },
  {
    key: 'showActivityStatus',
    title: 'Activity Status',
    subtitle: 'Show when you are active on SocialApp.',
  },
  {
    key: 'allowMentions',
    title: 'Allow Mentions',
    subtitle: 'Let other users mention your account.',
  },
  {
    key: 'personalizedAds',
    title: 'Personalized Ads',
    subtitle: 'Use activity data to personalize ads.',
  },
];

export const PrivacySettingsScreen: React.FC<Props> = ({navigation}) => {
  const insets = useSafeAreaInsets();
  const [privacy, setPrivacy] = useState<PrivacySettings>({
    privateAccount: false,
    showActivityStatus: true,
    allowMentions: true,
    personalizedAds: false,
  });
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;

    const hydrate = async () => {
      try {
        const settings = await loadSettings();
        if (mounted) {
          setPrivacy(settings.privacy);
        }
      } catch {
        if (mounted) {
          setError('Could not load privacy settings.');
        }
      }
    };

    void hydrate();
    return () => {
      mounted = false;
    };
  }, []);

  const toggleItem = (key: keyof PrivacySettings) => {
    setPrivacy(prev => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    setError('');
    setStatus('');
    try {
      await savePrivacySettings(privacy);
      setStatus('Privacy preferences saved.');
    } catch {
      setError('Could not save privacy settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={settingsStyles.root}>
      <DynamicBackground />
      <View style={{paddingTop: insets.top}}>
        <SettingsHeader
          title="Privacy Settings"
          subtitle="Choose how your profile and activity are shared"
          showBackButton
          onBackPress={navigation.goBack}
        />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={settingsStyles.container}>
        <View style={settingsStyles.cardShell}>
          <LinearGradient
            colors={['rgba(255,255,255,0.12)', 'rgba(255,255,255,0.02)']}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 1}}
            style={settingsStyles.cardGradient}
          />
          <View style={settingsStyles.cardContent}>
            {PRIVACY_ROWS.map((row, index) => (
              <View key={row.key}>
                <Pressable
                  onPress={() => toggleItem(row.key)}
                  style={settingsStyles.optionRow}>
                  <View style={settingsStyles.optionContent}>
                    <Text style={settingsStyles.optionTitle}>{row.title}</Text>
                    <Text style={settingsStyles.optionSubtitle}>{row.subtitle}</Text>
                  </View>
                  <ThemeToggle value={privacy[row.key]} onToggle={() => toggleItem(row.key)} />
                </Pressable>
                {index < PRIVACY_ROWS.length - 1 ? <View style={settingsStyles.rowDivider} /> : null}
              </View>
            ))}
          </View>
        </View>

        <Pressable
          onPress={handleSave}
          disabled={saving}
          style={settingsStyles.actionButton}>
          <Text style={settingsStyles.actionButtonText}>{saving ? 'Saving...' : 'Save Privacy Settings'}</Text>
        </Pressable>

        {status ? <Text style={settingsStyles.statusText}>{status}</Text> : null}
        {error ? <Text style={[settingsStyles.statusText, settingsStyles.statusError]}>{error}</Text> : null}
      </ScrollView>
    </View>
  );
};
