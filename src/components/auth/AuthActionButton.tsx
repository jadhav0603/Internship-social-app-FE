import React, {useEffect, useMemo} from 'react';
import {
  ActivityIndicator,
  Animated,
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
            'rgba(255, 248, 255, 0.98)',
            'rgba(241, 220, 255, 0.82)',
            'rgba(215, 185, 244, 0.5)',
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
    backgroundColor: 'rgba(108, 78, 144, 0.38)',
    borderWidth: 1,
    borderColor: 'rgba(245, 228, 255, 0.24)',
    shadowColor: '#14091f',
    shadowOpacity: 0.3,
    shadowRadius: 12,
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
    borderColor: 'rgba(250, 239, 255, 0.38)',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    shadowColor: '#2a103d',
    shadowOpacity: 0.22,
    shadowRadius: 10,
    shadowOffset: {
      width: 0,
      height: 3,
    },
    elevation: 5,
  },
  shellPressed: {
    borderColor: 'rgba(245, 214, 255, 0.5)',
  },
  innerShadow: {
    ...StyleSheet.absoluteFill,
    borderRadius: 26,
    backgroundColor: 'rgba(186, 154, 220, 0.92)',
    shadowColor: '#f7e7ff',
    shadowOpacity: 0.08,
    shadowRadius: 5,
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
    backgroundColor: 'rgba(255,255,255,0.46)',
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
