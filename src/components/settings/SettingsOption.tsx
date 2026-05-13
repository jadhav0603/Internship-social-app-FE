import React from 'react';
import {Pressable, Text, View} from 'react-native';
import Svg, {Path, Circle} from 'react-native-svg';
import {useTheme} from '../../context/ThemeContext';
import {useSettingsStyles} from '../../styles/settingsStyles';
import {Colors} from '../../theme';
import {SettingsOptionConfig} from '../../utils/settingsConstants';
import {ThemeToggle} from './ThemeToggle';

type SettingsOptionProps = {
  option: SettingsOptionConfig;
  showDivider?: boolean;
  onPress?: () => void;
  toggleValue?: boolean;
  onToggle?: () => void;
};

const OptionIcon: React.FC<{
  iconKey: SettingsOptionConfig['iconKey'];
  iconColor: string;
}> = ({iconKey, iconColor}) => {
  if (iconKey === 'user') {
    return (
      <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
        <Circle cx={12} cy={8} r={3.5} stroke={iconColor} strokeWidth={1.8} />
        <Path
          d="M5 19c1.1-3.1 3.8-4.7 7-4.7s5.9 1.6 7 4.7"
          stroke={iconColor}
          strokeWidth={1.8}
          strokeLinecap="round"
        />
      </Svg>
    );
  }

  if (iconKey === 'lock') {
    return (
      <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
        <Path
          d="M7.5 11V8.5a4.5 4.5 0 0 1 9 0V11"
          stroke={iconColor}
          strokeWidth={1.8}
          strokeLinecap="round"
        />
        <Path
          d="M6.5 11.5h11a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1v-6a1 1 0 0 1 1-1z"
          stroke={iconColor}
          strokeWidth={1.8}
        />
      </Svg>
    );
  }

  if (iconKey === 'bookmark') {
    return (
      <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
        <Path
          d="M17.5 20.2L12 16.3l-5.5 3.9V6.5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v13.7z"
          stroke={iconColor}
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    );
  }

  if (iconKey === 'favourite') {
    return (
      <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
        <Path
          d="M12 20.5l-1.2-1.1C6.1 15.2 3 12.4 3 8.9A4.9 4.9 0 0 1 7.9 4 5.3 5.3 0 0 1 12 6.1 5.3 5.3 0 0 1 16.1 4 4.9 4.9 0 0 1 21 8.9c0 3.5-3.1 6.3-7.8 10.5L12 20.5z"
          stroke={iconColor}
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    );
  }

  if (iconKey === 'clock') {
    return (
      <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
        <Circle cx={12} cy={12} r={8} stroke={iconColor} strokeWidth={1.8} />
        <Path
          d="M12 7.5V12l3 2"
          stroke={iconColor}
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    );
  }

  if (iconKey === 'shield') {
    return (
      <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
        <Path
          d="M12 3l7 2.8v5.4c0 4.2-2.8 8-7 9.8-4.2-1.8-7-5.6-7-9.8V5.8L12 3z"
          stroke={iconColor}
          strokeWidth={1.8}
          strokeLinejoin="round"
        />
      </Svg>
    );
  }

  if (iconKey === 'blocked') {
    return (
      <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
        <Circle cx={12} cy={12} r={8} stroke={iconColor} strokeWidth={1.8} />
        <Path
          d="M8.5 15.5l7-7"
          stroke={iconColor}
          strokeWidth={1.8}
          strokeLinecap="round"
        />
      </Svg>
    );
  }

  if (iconKey === 'theme') {
    return (
      <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
        <Path
          d="M21 12.8A8.8 8.8 0 1 1 11.2 3a7.1 7.1 0 0 0 9.8 9.8z"
          stroke={iconColor}
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    );
  }

  if (iconKey === 'info') {
    return (
      <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
        <Circle cx={12} cy={12} r={8} stroke={iconColor} strokeWidth={1.8} />
        <Path
          d="M12 11v5"
          stroke={iconColor}
          strokeWidth={1.8}
          strokeLinecap="round"
        />
        <Circle cx={12} cy={8} r={1} fill={iconColor} />
      </Svg>
    );
  }

  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
      <Circle cx={12} cy={12} r={3} stroke={iconColor} strokeWidth={1.8} />
      <Path
        d="M12 4v2.2M12 17.8V20M20 12h-2.2M6.2 12H4M17.6 6.4l-1.6 1.6M8 16l-1.6 1.6M17.6 17.6L16 16M8 8L6.4 6.4"
        stroke={iconColor}
        strokeWidth={1.8}
        strokeLinecap="round"
      />
    </Svg>
  );
};

export const SettingsOption: React.FC<SettingsOptionProps> = ({
  option,
  showDivider = false,
  onPress,
  toggleValue = false,
  onToggle,
}) => {
  const settingsStyles = useSettingsStyles();
  const {isDarkMode} = useTheme();
  const iconColor = isDarkMode ? Colors.text.primary : '#0B0D12';
  const chevronColor = isDarkMode ? Colors.text.tertiary : 'rgba(11,13,18,0.45)';

  const content = (
    <View style={settingsStyles.optionRow}>
      <View style={settingsStyles.optionIconWrap}>
        <OptionIcon iconKey={option.iconKey} iconColor={iconColor} />
      </View>
      <View style={settingsStyles.optionContent}>
        <Text style={settingsStyles.optionTitle}>{option.title}</Text>
        <Text style={settingsStyles.optionSubtitle}>{option.subtitle}</Text>
      </View>
      {option.type === 'toggle' ? (
        <ThemeToggle value={toggleValue} onToggle={onToggle ?? (() => undefined)} />
      ) : (
        <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
          <Path
            d="M9 5l7 7-7 7"
            stroke={chevronColor}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      )}
    </View>
  );

  return (
    <View>
      {option.type === 'link' ? (
        <Pressable onPress={onPress}>{content}</Pressable>
      ) : (
        content
      )}
      {showDivider ? <View style={settingsStyles.rowDivider} /> : null}
    </View>
  );
};
