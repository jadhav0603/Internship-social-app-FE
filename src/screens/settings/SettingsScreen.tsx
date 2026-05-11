import React from 'react';
import {Modal, Pressable, ScrollView, StatusBar, Text, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {useNavigation} from '@react-navigation/native';
import {DynamicBackground} from '../../components/feed/DynamicBackground';
import {SettingsHeader} from '../../components/settings/SettingsHeader';
import {SettingsOption} from '../../components/settings/SettingsOption';
import {SettingsSection} from '../../components/settings/SettingsSection';
import {settingsStyles} from '../../styles/settingsStyles';
import {SETTINGS_SECTIONS} from '../../utils/settingsConstants';
import {SettingsStackParamList} from '../../navigation/SettingsNavigator';
import {SettingsRouteName} from '../../utils/settingsConstants';
import {useTheme} from '../../context/ThemeContext';

type SettingsNavProp = NativeStackNavigationProp<SettingsStackParamList>;

type SettingsScreenProps = {
  onSignOut: () => Promise<void>;
};

export const SettingsScreen: React.FC<SettingsScreenProps> = ({onSignOut}) => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<SettingsNavProp>();
  const {isDarkMode, toggleTheme} = useTheme();
  const [signingOut, setSigningOut] = React.useState(false);
  const [showLogoutModal, setShowLogoutModal] = React.useState(false);
  const navigateTo = (routeName: SettingsRouteName) => navigation.navigate(routeName);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await onSignOut();
    } finally {
      setSigningOut(false);
    }
  };

  const openSignOutModal = () => {
    if (signingOut) {
      return;
    }
    setShowLogoutModal(true);
  };

  const closeSignOutModal = () => {
    if (signingOut) {
      return;
    }
    setShowLogoutModal(false);
  };

  const confirmSignOut = async () => {
    setShowLogoutModal(false);
    await handleSignOut();
  };

  return (
    <View style={settingsStyles.root}>
      <DynamicBackground />
      <StatusBar translucent barStyle="light-content" backgroundColor="transparent" />
      <View style={{paddingTop: insets.top}}>
        <SettingsHeader
          title="Settings"
          subtitle="Manage your account and app preferences"
          showBackButton
          titleInline
          onBackPress={navigation.goBack}
        />
      </View>

      <ScrollView
        contentContainerStyle={settingsStyles.container}
        showsVerticalScrollIndicator={false}>
        {SETTINGS_SECTIONS.map(section => (
          <SettingsSection key={section.id} title={section.title}>
            {section.options.map((option, index) => {
              const routeName = option.routeName;
              const isThemeModeToggle = option.id === 'theme-mode';

              return (
                <SettingsOption
                  key={option.id}
                  option={option}
                  showDivider={index < section.options.length - 1}
                  toggleValue={option.type === 'toggle' ? (isThemeModeToggle ? isDarkMode : false) : undefined}
                  onToggle={option.type === 'toggle' && isThemeModeToggle ? toggleTheme : undefined}
                  onPress={
                    option.type === 'link' && routeName
                      ? () => navigateTo(routeName)
                      : undefined
                  }
                />
              );
            })}
          </SettingsSection>
        ))}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Log out"
          onPress={openSignOutModal}
          disabled={signingOut}
          style={[settingsStyles.logoutButton, signingOut && settingsStyles.logoutButtonDisabled]}>
          <Text style={settingsStyles.logoutButtonText}>
            {signingOut ? 'Logging out...' : 'Log Out'}
          </Text>
        </Pressable>
      </ScrollView>

      <Modal
        visible={showLogoutModal}
        transparent
        animationType="fade"
        onRequestClose={closeSignOutModal}>
        <View style={settingsStyles.popupBackdrop}>
          <View style={settingsStyles.popupCard}>
            <Text style={settingsStyles.popupTitle}>Log out</Text>
            <Text style={settingsStyles.popupMessage}>
              Are you sure you want to log out?
            </Text>
            <View style={settingsStyles.popupButtonsRow}>
              <Pressable
                onPress={closeSignOutModal}
                style={[settingsStyles.popupButton, settingsStyles.popupCancelButton]}>
                <Text style={settingsStyles.popupCancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  void confirmSignOut();
                }}
                style={[settingsStyles.popupButton, settingsStyles.popupLogoutButton]}>
                <Text style={settingsStyles.popupLogoutText}>Log out</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};
