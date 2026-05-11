import React from 'react';
import {Text, View} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import {settingsStyles} from '../../styles/settingsStyles';

type SettingsSectionProps = {
  title: string;
  children: React.ReactNode;
};

export const SettingsSection: React.FC<SettingsSectionProps> = ({title, children}) => (
  <View style={settingsStyles.sectionWrap}>
    <Text style={settingsStyles.sectionTitle}>{title}</Text>
    <View style={settingsStyles.cardShell}>
      <LinearGradient
        colors={['rgba(255,255,255,0.12)', 'rgba(255,255,255,0.02)']}
        start={{x: 0, y: 0}}
        end={{x: 1, y: 1}}
        style={settingsStyles.cardGradient}
      />
      <View style={settingsStyles.cardContent}>{children}</View>
    </View>
  </View>
);
