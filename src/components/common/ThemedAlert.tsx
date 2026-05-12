// ─────────────────────────────────────────────
//  ThemedAlert — Premium Dark Glassmorphism Alert
//  Drop-in replacement for React Native Alert.alert
// ─────────────────────────────────────────────
import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  Animated,
  BackHandler,
  Dimensions,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {Colors} from '../../theme/colors';
import {Fonts} from '../../theme/fonts';
import {Radius} from '../../theme/radius';
import {Spacing} from '../../theme/spacing';

// ── Types ───────────────────────────────────────
export type ThemedAlertButton = {
  text: string;
  onPress?: () => void;
  style?: 'default' | 'cancel' | 'destructive';
};

type AlertQueueEntry = {
  title: string;
  message?: string;
  buttons?: ThemedAlertButton[];
};

// ── Singleton queue + listeners ─────────────────
let alertListener: ((entry: AlertQueueEntry) => void) | null = null;

/**
 * Drop-in replacement for Alert.alert(title, message?, buttons?)
 *
 * Usage:
 *   import { showAlert } from '../components/common/ThemedAlert';
 *   showAlert('Title', 'Body text');
 *   showAlert('Delete?', 'Are you sure?', [
 *     { text: 'Cancel', style: 'cancel' },
 *     { text: 'Delete', style: 'destructive', onPress: handleDelete },
 *   ]);
 */
export function showAlert(
  title: string,
  message?: string,
  buttons?: ThemedAlertButton[],
) {
  const entry: AlertQueueEntry = {title, message, buttons};
  if (alertListener) {
    alertListener(entry);
  }
}

// ── Component ───────────────────────────────────
const {width: SCREEN_WIDTH} = Dimensions.get('window');
const CARD_WIDTH = Math.min(SCREEN_WIDTH - 48, 360);

const ThemedAlertProvider: React.FC<{children: React.ReactNode}> = ({
  children,
}) => {
  const [queue, setQueue] = useState<AlertQueueEntry[]>([]);
  const current = queue[0] ?? null;
  const scaleAnim = useRef(new Animated.Value(0.88)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  // Subscribe once on mount
  useEffect(() => {
    alertListener = (entry: AlertQueueEntry) => {
      setQueue(prev => [...prev, entry]);
    };
    return () => {
      alertListener = null;
    };
  }, []);

  // Animate in when a new alert is visible
  useEffect(() => {
    if (!current) return;

    scaleAnim.setValue(0.88);
    opacityAnim.setValue(0);

    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        useNativeDriver: true,
        damping: 18,
        stiffness: 260,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      }),
    ]).start();
  }, [current, opacityAnim, scaleAnim]);

  const dismiss = useCallback(
    (onPress?: () => void) => {
      Animated.parallel([
        Animated.timing(scaleAnim, {
          toValue: 0.88,
          duration: 140,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 0,
          duration: 140,
          useNativeDriver: true,
        }),
      ]).start(() => {
        setQueue(prev => prev.slice(1));
        onPress?.();
      });
    },
    [opacityAnim, scaleAnim],
  );

  // Handle Android back button
  useEffect(() => {
    if (!current) return;

    const handler = BackHandler.addEventListener('hardwareBackPress', () => {
      dismiss();
      return true;
    });

    return () => handler.remove();
  }, [current, dismiss]);

  if (!current) {
    return <>{children}</>;
  }

  const resolvedButtons =
    current.buttons && current.buttons.length > 0
      ? current.buttons
      : [{text: 'OK', style: 'default' as const}];

  const cancelButton = resolvedButtons.find(b => b.style === 'cancel');
  const actionButtons = resolvedButtons.filter(b => b.style !== 'cancel');

  return (
    <>
      {children}

      <Modal
        visible
        transparent
        statusBarTranslucent
        animationType="none"
        onRequestClose={() => dismiss()}>
        <View style={styles.backdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => dismiss(cancelButton?.onPress)}
          />

          <Animated.View
            style={[
              styles.card,
              {
                opacity: opacityAnim,
                transform: [{scale: scaleAnim}],
              },
            ]}>
            {/* Glow effect */}
            <View pointerEvents="none" style={styles.glowTop} />

            {/* Header */}
            <Text style={styles.title}>{current.title}</Text>
            {current.message ? (
              <Text style={styles.message}>{current.message}</Text>
            ) : null}

            {/* Divider */}
            <View style={styles.divider} />

            {/* Buttons */}
            <View
              style={
                resolvedButtons.length <= 2
                  ? styles.buttonRowHorizontal
                  : styles.buttonRowVertical
              }>
              {cancelButton ? (
                <Pressable
                  style={({pressed}) => [
                    styles.button,
                    styles.cancelButton,
                    resolvedButtons.length <= 2 && styles.buttonFlex,
                    pressed && styles.buttonPressed,
                  ]}
                  onPress={() => dismiss(cancelButton.onPress)}>
                  <Text style={styles.cancelText}>{cancelButton.text}</Text>
                </Pressable>
              ) : null}

              {actionButtons.map((btn, index) => {
                const isDestructive = btn.style === 'destructive';
                return (
                  <Pressable
                    key={`${btn.text}-${index}`}
                    style={({pressed}) => [
                      styles.button,
                      isDestructive
                        ? styles.destructiveButton
                        : styles.defaultButton,
                      resolvedButtons.length <= 2 && styles.buttonFlex,
                      pressed && styles.buttonPressed,
                    ]}
                    onPress={() => dismiss(btn.onPress)}>
                    <Text
                      style={[
                        styles.buttonText,
                        isDestructive
                          ? styles.destructiveText
                          : styles.defaultText,
                      ]}>
                      {btn.text}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </Animated.View>
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
  },
  card: {
    width: CARD_WIDTH,
    borderRadius: Radius.xxl,
    backgroundColor: Colors.bg.elevated,
    borderWidth: 1,
    borderColor: Colors.glass.borderBright,
    overflow: 'hidden',
    paddingTop: Spacing.xl,
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.base,
    // Shadow
    shadowColor: Colors.accent.purple,
    shadowOffset: {width: 0, height: 0},
    shadowOpacity: 0.18,
    shadowRadius: 32,
    elevation: 24,
  },
  glowTop: {
    position: 'absolute',
    top: -1,
    left: 24,
    right: 24,
    height: 2,
    borderRadius: 999,
    backgroundColor: Colors.accent.purpleLight,
    opacity: 0.6,
  },
  title: {
    color: Colors.text.primary,
    fontSize: Fonts.size.xl,
    fontWeight: Fonts.weight.bold,
    letterSpacing: 0.2,
    marginBottom: Spacing.sm,
    textAlign: 'center',
  },
  message: {
    color: Colors.text.secondary,
    fontSize: Fonts.size.base,
    fontWeight: Fonts.weight.regular,
    lineHeight: Fonts.size.base * Fonts.lineHeight.relaxed,
    textAlign: 'center',
    marginBottom: Spacing.xs,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.glass.border,
    marginTop: Spacing.md,
    marginBottom: Spacing.md,
    marginHorizontal: -Spacing.lg,
  },
  buttonRowHorizontal: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  buttonRowVertical: {
    gap: Spacing.sm,
  },
  buttonFlex: {
    flex: 1,
  },
  button: {
    minHeight: 46,
    borderRadius: Radius.button,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.sm,
  },
  buttonPressed: {
    opacity: 0.7,
  },
  cancelButton: {
    backgroundColor: Colors.glass.surface,
    borderWidth: 1,
    borderColor: Colors.glass.border,
  },
  defaultButton: {
    backgroundColor: 'rgba(123, 97, 255, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(123, 97, 255, 0.32)',
  },
  destructiveButton: {
    backgroundColor: 'rgba(255, 59, 48, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255, 59, 48, 0.28)',
  },
  buttonText: {
    fontSize: Fonts.size.md,
    fontWeight: Fonts.weight.semibold,
  },
  cancelText: {
    color: Colors.text.secondary,
    fontSize: Fonts.size.md,
    fontWeight: Fonts.weight.semibold,
  },
  defaultText: {
    color: Colors.accent.purpleLight,
  },
  destructiveText: {
    color: Colors.error,
  },
});

export default ThemedAlertProvider;
