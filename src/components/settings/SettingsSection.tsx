import React from 'react';
import {Text, View} from 'react-native';
import {useSettingsStyles} from '../../styles/settingsStyles';

type SettingsSectionProps = {
  title: string;
  children: React.ReactNode;
};

export const SettingsSection: React.FC<SettingsSectionProps> = ({title, children}) => {
  const settingsStyles = useSettingsStyles();

  return (
    <View style={settingsStyles.sectionWrap}>
      <Text style={settingsStyles.sectionTitle}>{title}</Text>
      <View style={settingsStyles.cardShell}>
        <View style={settingsStyles.cardContent}>{children}</View>
      </View>
    </View>
  );
};
