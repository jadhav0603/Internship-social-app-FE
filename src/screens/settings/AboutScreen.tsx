import React, {useEffect, useMemo, useState} from 'react';
import {Image, ScrollView, StatusBar, StyleSheet, Text, View} from 'react-native';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import {DynamicBackground} from '../../components/feed/DynamicBackground';
import {SettingsHeader} from '../../components/settings/SettingsHeader';
import {SettingsStackParamList} from '../../navigation/SettingsNavigator';
import {AboutProfile, loadAboutProfile} from '../../services/settingsService';
import {settingsStyles} from '../../styles/settingsStyles';
import {Colors, Fonts} from '../../theme';

type Props = NativeStackScreenProps<SettingsStackParamList, 'About'>;

const formatJoinedDate = (dateValue: string | null): string => {
  if (!dateValue) {
    return 'Not available';
  }

  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) {
    return 'Not available';
  }

  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
};

export const AboutScreen: React.FC<Props> = ({navigation}) => {
  const insets = useSafeAreaInsets();
  const [profile, setProfile] = useState<AboutProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;

    const hydrate = async () => {
      setLoading(true);
      setError('');

      try {
        const data = await loadAboutProfile();
        if (mounted) {
          setProfile(data);
        }
      } catch {
        if (mounted) {
          setError('Could not load profile details.');
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    hydrate();

    return () => {
      mounted = false;
    };
  }, []);

  const fallbackInitial = useMemo(
    () => (profile?.displayName?.trim()?.charAt(0) || 'U').toUpperCase(),
    [profile?.displayName],
  );

  return (
    <View style={settingsStyles.root}>
      <DynamicBackground />
      <StatusBar translucent barStyle="light-content" backgroundColor="transparent" />

      <View style={{paddingTop: insets.top}}>
        <SettingsHeader
          title="About your profile"
          subtitle="Account details used on your profile"
          showBackButton
          onBackPress={navigation.goBack}
        />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={settingsStyles.formWrap}>
        <View style={settingsStyles.cardShell}>
          <LinearGradient
            colors={['rgba(255,255,255,0.12)', 'rgba(255,255,255,0.02)']}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 1}}
            style={settingsStyles.cardGradient}
          />
          <View style={styles.cardContent}>
            <View style={styles.profileTopRow}>
              {profile?.photoURL ? (
                <Image source={{uri: profile.photoURL}} style={styles.avatarImage} />
              ) : (
                <View style={styles.avatarFallback}>
                  <Text style={styles.avatarInitial}>{fallbackInitial}</Text>
                </View>
              )}
              <View style={styles.profileMeta}>
                <Text style={styles.profileName}>{profile?.displayName || 'User'}</Text>
                <Text style={styles.profileLabel}>Profile account</Text>
              </View>
            </View>

            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Name</Text>
              <Text style={styles.infoValue}>{profile?.displayName || 'Not available'}</Text>
            </View>
            <View style={styles.infoDivider} />
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Date joined</Text>
              <Text style={styles.infoValue}>
                {loading ? 'Loading...' : formatJoinedDate(profile?.accountCreatedAt || null)}
              </Text>
            </View>

            {error ? <Text style={styles.errorText}>{error}</Text> : null}
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  cardContent: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  profileTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 16,
  },
  avatarImage: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  avatarFallback: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    backgroundColor: 'rgba(255,255,255,0.10)',
  },
  avatarInitial: {
    color: Colors.text.primary,
    fontSize: Fonts.size.xl,
    fontWeight: Fonts.weight.bold,
  },
  profileMeta: {
    flex: 1,
  },
  profileName: {
    color: Colors.text.primary,
    fontSize: Fonts.size.lg,
    fontWeight: Fonts.weight.semibold,
  },
  profileLabel: {
    marginTop: 4,
    color: Colors.text.secondary,
    fontSize: Fonts.size.sm,
  },
  infoRow: {
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  infoLabel: {
    color: Colors.text.secondary,
    fontSize: Fonts.size.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  infoValue: {
    flexShrink: 1,
    color: Colors.text.primary,
    fontSize: Fonts.size.md,
    fontWeight: Fonts.weight.semibold,
    textAlign: 'right',
  },
  infoDivider: {
    height: 1,
    backgroundColor: Colors.glass.borderSubtle,
  },
  errorText: {
    marginTop: 12,
    color: Colors.error,
    fontSize: Fonts.size.sm,
  },
});
