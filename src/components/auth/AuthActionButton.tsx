import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import {colors} from '../../theme';

type AuthActionButtonProps = {
  disabled?: boolean;
  label: string;
  loading?: boolean;
  onPress: () => void;
};

const AuthActionButton = ({
  disabled = false,
  label,
  loading = false,
  onPress,
}: AuthActionButtonProps) => (
    <View style={[styles.wrapper, disabled ? styles.disabled : null]}>
      <View pointerEvents="none" style={styles.backPlate} />
      <Pressable onPress={onPress} disabled={disabled} style={({pressed}) => [styles.shell, pressed ? styles.shellPressed : null]}>
        <View pointerEvents="none" style={styles.innerShadow} />
        <LinearGradient
          pointerEvents="none"
          colors={[
            'rgba(222, 198, 255, 0.42)',
            'rgba(145, 96, 209, 0.24)',
            'rgba(82, 45, 136, 0.12)',
            'transparent',
          ]}
          locations={[0, 0.22, 0.48, 0.72]}
          start={{x: 0.5, y: 0}}
          end={{x: 0.5, y: 1}}
          style={styles.topHighlight}
        />
        <View pointerEvents="none" style={styles.edgeGlow} />
        {loading ? (
          <ActivityIndicator color={colors.textPrimary} />
        ) : (
          <Text style={styles.label}>{label}</Text>
        )}
      </Pressable>
    </View>
  );

const styles = StyleSheet.create({
  wrapper: {
    position: 'relative',
    width: '88%',
    alignSelf: 'center',
    height: 42,
    marginTop: 8,
    marginBottom: 10,
  },
  disabled: {
    opacity: 0.7,
  },
  backPlate: {
    position: 'absolute',
    top: -2,
    right: -2,
    bottom: -2,
    left: -2,
    borderRadius: 22,
    backgroundColor: 'rgba(58, 24, 96, 0.7)',
    borderWidth: 1,
    borderColor: 'rgba(195, 151, 255, 0.2)',
    shadowColor: '#12051f',
    shadowOpacity: 0.28,
    shadowRadius: 8,
    shadowOffset: {
      width: 0,
      height: 8,
    },
    elevation: 6,
  },
  shell: {
    flex: 1,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(217, 185, 255, 0.28)',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    shadowColor: '#220733',
    shadowOpacity: 0.22,
    shadowRadius: 6,
    shadowOffset: {
      width: 0,
      height: 3,
    },
    elevation: 5,
  },
  shellPressed: {
    borderColor: 'rgba(230, 198, 255, 0.48)',
  },
  innerShadow: {
    ...StyleSheet.absoluteFill,
    borderRadius: 20,
    backgroundColor: 'rgba(72, 32, 118, 0.96)',
    shadowColor: '#f1dcff',
    shadowOpacity: 0.06,
    shadowRadius: 4,
    shadowOffset: {
      width: 0,
      height: -1,
    },
  },
  topHighlight: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '68%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  edgeGlow: {
    position: 'absolute',
    top: 1,
    left: 1,
    right: 1,
    height: 1,
    backgroundColor: 'rgba(232,219,255,0.28)',
  },
  label: {
    color: '#fffaff',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 1.25,
    textTransform: 'uppercase',
  },
});

export default AuthActionButton;
