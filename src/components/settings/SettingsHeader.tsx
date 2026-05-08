import React from 'react';
import {Pressable, Text, View} from 'react-native';
import {BlurView} from '@react-native-community/blur';
import LinearGradient from 'react-native-linear-gradient';
import Svg, {Path} from 'react-native-svg';
import {settingsStyles} from '../../styles/settingsStyles';
import {Colors} from '../../theme';

type SettingsHeaderProps = {
  title: string;
  subtitle?: string;
  showBackButton?: boolean;
  onBackPress?: () => void;
  rightSlot?: React.ReactNode;
  titleInline?: boolean;
};

export const SettingsHeader: React.FC<SettingsHeaderProps> = ({
  title,
  subtitle,
  showBackButton = false,
  onBackPress,
  rightSlot,
  titleInline = true,
}) => (
  <View style={settingsStyles.headerWrap}>
    <View style={settingsStyles.headerShell}>
      <BlurView
        style={settingsStyles.headerGradient}
        blurType="dark"
        blurAmount={20}
        overlayColor="rgba(15,15,22,0.40)"
      />
      <LinearGradient
        colors={['rgba(255,255,255,0.14)', 'rgba(255,255,255,0.02)']}
        start={{x: 0, y: 0}}
        end={{x: 1, y: 1}}
        style={settingsStyles.headerGradient}
      />
      <View style={settingsStyles.headerContent}>
        <View style={settingsStyles.headerTopRow}>
          <View style={settingsStyles.headerLeftGroup}>
            {showBackButton ? (
              <Pressable
                accessibilityLabel="Go back"
                accessibilityRole="button"
                onPress={onBackPress}
                style={settingsStyles.backButton}>
                <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
                  <Path
                    d="M14.5 5L7.5 12L14.5 19"
                    stroke={Colors.text.primary}
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </Svg>
              </Pressable>
            ) : (
              <View style={settingsStyles.headerSpacer} />
            )}
            {titleInline ? <Text style={settingsStyles.headerTitleInline}>{title}</Text> : null}
          </View>
          {rightSlot ?? <View style={settingsStyles.headerSpacer} />}
        </View>
        {!titleInline ? <Text style={settingsStyles.headerTitle}>{title}</Text> : null}
        {subtitle ? <Text style={settingsStyles.headerSubtitle}>{subtitle}</Text> : null}
      </View>
    </View>
  </View>
);
