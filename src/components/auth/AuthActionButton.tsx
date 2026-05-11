import React, {useEffect, useMemo} from 'react';
import {
  ActivityIndicator,
  Animated,
  Pressable,
  StyleSheet,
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
}: AuthActionButtonProps) => {
  const letters = useMemo(() => label.split(''), [label]);
  const glowValues = useMemo(
    () => letters.map(() => new Animated.Value(0.38)),
    [letters],
  );

  useEffect(() => {
    const loops = glowValues.map((glowValue, index) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(index * 90),
          Animated.timing(glowValue, {
            toValue: 1,
            duration: 620,
            useNativeDriver: true,
          }),
          Animated.timing(glowValue, {
            toValue: 0.38,
            duration: 860,
            useNativeDriver: true,
          }),
          Animated.delay(Math.max(letters.length - index - 1, 0) * 55),
        ]),
      ),
    );

    loops.forEach(loop => loop.start());

    return () => {
      loops.forEach(loop => loop.stop());
      glowValues.forEach(glowValue => glowValue.setValue(0.38));
    };
  }, [glowValues, letters.length]);

  return (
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
          <View style={styles.labelRow}>
            {letters.map((letter, index) => (
              <Animated.Text
                key={`${letter}-${index}`}
                style={[
                  styles.letter,
                  {
                    opacity: glowValues[index],
                    transform: [
                      {
                        scale: glowValues[index].interpolate({
                          inputRange: [0.38, 1],
                          outputRange: [1, 1.06],
                        }),
                      },
                    ],
                  },
                ]}>
                {letter === ' ' ? '\u00A0' : letter}
              </Animated.Text>
            ))}
          </View>
        )}
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    position: 'relative',
    width: '100%',
    height: 52,
    marginTop: 14,
    marginBottom: 16,
  },
  disabled: {
    opacity: 0.7,
  },
  backPlate: {
    position: 'absolute',
    top: -3,
    right: -3,
    bottom: -3,
    left: -3,
    borderRadius: 30,
    backgroundColor: 'rgba(58, 24, 96, 0.7)',
    borderWidth: 1,
    borderColor: 'rgba(195, 151, 255, 0.28)',
    shadowColor: '#12051f',
    shadowOpacity: 0.42,
    shadowRadius: 14,
    shadowOffset: {
      width: 0,
      height: 8,
    },
    elevation: 6,
  },
  shell: {
    flex: 1,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: 'rgba(217, 185, 255, 0.34)',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    shadowColor: '#220733',
    shadowOpacity: 0.3,
    shadowRadius: 12,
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
    borderRadius: 26,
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
    height: '72%',
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
  },
  edgeGlow: {
    position: 'absolute',
    top: 1,
    left: 1,
    right: 1,
    height: 1,
    backgroundColor: 'rgba(232,219,255,0.28)',
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  letter: {
    color: '#fffaff',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 2.1,
    textShadowColor: 'rgba(255,243,255,0.95)',
    textShadowOffset: {
      width: 0,
      height: 0,
    },
    textShadowRadius: 4,
  },
});

export default AuthActionButton;
