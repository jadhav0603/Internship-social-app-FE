import React from 'react';
import {Pressable, Text, View} from 'react-native';
import Svg, {Path} from 'react-native-svg';
import {useTheme} from '../../context/ThemeContext';
import {useSettingsStyles} from '../../styles/settingsStyles';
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
}) => {
  const settingsStyles = useSettingsStyles();
  const {isDarkMode} = useTheme();
  const iconColor = isDarkMode ? Colors.text.primary : '#0B0D12';

  return (
    <View style={settingsStyles.headerWrap}>
      <View style={settingsStyles.headerShell}>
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
                      stroke={iconColor}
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
};
