import {BlurView} from '@react-native-community/blur';
import React from 'react';
import {Pressable, Text, View} from 'react-native';
import Svg, {Path} from 'react-native-svg';
import {Colors} from '../../../theme';
import {editProfileHeaderStyles as styles} from './EditProfileHeader.style';

const BackIcon = () => (
  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
    <Path
      d="M15 18l-6-6 6-6"
      stroke={Colors.text.primary}
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

type EditProfileHeaderProps = {
  topInset: number;
  onBack: () => void;
};

export const EditProfileHeader: React.FC<EditProfileHeaderProps> = ({topInset, onBack}) => {
  return (
    <View style={[styles.headerContainer, {paddingTop: topInset, height: topInset + 72}]}>
      <BlurView
        style={styles.absoluteFill}
        blurType="dark"
        blurAmount={15}
        reducedTransparencyFallbackColor="#0D0D0F"
      />
      <Pressable style={styles.iconButton} onPress={onBack}>
        <BackIcon />
      </Pressable>
      <Text style={styles.title}>Edit Profile</Text>
      <View style={styles.spacer} />
    </View>
  );
};
