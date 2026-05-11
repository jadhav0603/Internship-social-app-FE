import React from 'react';
import {Image, StyleSheet, Text, View} from 'react-native';
import {Colors} from '../../theme/colors';
import {Fonts} from '../../theme/fonts';

type SocialAvatarProps = {
  name: string;
  uri?: string;
  size?: number;
};

export const SocialAvatar: React.FC<SocialAvatarProps> = ({
  name,
  uri,
  size = 40,
}) => {
  const initial = name.trim().charAt(0).toUpperCase() || 'U';

  if (uri) {
    return (
      <Image
        source={{uri}}
        style={[
          styles.image,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
          },
        ]}
      />
    );
  }

  return (
    <View
      style={[
        styles.fallback,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
        },
      ]}>
      <Text style={[styles.initial, {fontSize: Math.max(14, size * 0.38)}]}>{initial}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  image: {
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  fallback: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(123,97,255,0.28)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  initial: {
    color: Colors.text.primary,
    fontWeight: Fonts.weight.bold,
  },
});
