import React from 'react';
import {Pressable, StatusBar, Text, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {useNavigation} from '@react-navigation/native';
import Svg, {Circle, G, Rect} from 'react-native-svg';
import {BottomNavBar} from '../../components/navigation/BottomNavBar';
import {settingsStyles} from '../../styles/settingsStyles';
import {RootStackParamList} from '../../navigation/RootNavigator';
import {Colors} from '../../theme';

type ProfileNav = NativeStackNavigationProp<RootStackParamList>;

export const ProfileScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<ProfileNav>();

  return (
    <View style={settingsStyles.profileRoot}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.bg.primary} />

      <View style={[settingsStyles.profileHeader, {paddingTop: insets.top + 8}]}>
        <Text style={settingsStyles.profileTitle}>Profile</Text>
        <Pressable
          accessibilityLabel="Open settings"
          accessibilityRole="button"
          onPress={() => navigation.navigate('Settings')}
          style={settingsStyles.iconButton}>
          <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
            <G>
              <Rect x={11.1} y={1.5} width={1.8} height={4.2} rx={0.6} fill="#6F8FB3" />
              <Rect x={11.1} y={1.5} width={1.8} height={4.2} rx={0.6} fill="#6F8FB3" transform="rotate(45 12 12)" />
              <Rect x={11.1} y={1.5} width={1.8} height={4.2} rx={0.6} fill="#6F8FB3" transform="rotate(90 12 12)" />
              <Rect x={11.1} y={1.5} width={1.8} height={4.2} rx={0.6} fill="#6F8FB3" transform="rotate(135 12 12)" />
              <Rect x={11.1} y={1.5} width={1.8} height={4.2} rx={0.6} fill="#6F8FB3" transform="rotate(180 12 12)" />
              <Rect x={11.1} y={1.5} width={1.8} height={4.2} rx={0.6} fill="#6F8FB3" transform="rotate(225 12 12)" />
              <Rect x={11.1} y={1.5} width={1.8} height={4.2} rx={0.6} fill="#6F8FB3" transform="rotate(270 12 12)" />
              <Rect x={11.1} y={1.5} width={1.8} height={4.2} rx={0.6} fill="#6F8FB3" transform="rotate(315 12 12)" />
            </G>
            <Circle cx={12} cy={12} r={8} fill="#6F8FB3" />
            <Circle cx={12} cy={12} r={5.6} fill="#87AECB" />
            <Circle cx={12} cy={12} r={2.8} fill="#0B0B0E" />
          </Svg>
        </Pressable>
      </View>

      <View style={settingsStyles.profileBody}>
        <Text style={settingsStyles.optionTitle}>Profile details coming next</Text>
        <Text style={settingsStyles.profileSubtext}>
          Settings is now connected from the top-right icon and ready for account updates.
        </Text>
      </View>

      <BottomNavBar />
    </View>
  );
};
