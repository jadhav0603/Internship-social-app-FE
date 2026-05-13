// ─────────────────────────────────────────────
//  ThemedToast — Bottom-docked Glassmorphism Notification
// ─────────────────────────────────────────────
import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  Animated,
  Dimensions,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Colors} from '../../theme/colors';
import {Fonts} from '../../theme/fonts';
import {Radius} from '../../theme/radius';
import {Spacing} from '../../theme/spacing';

export type ToastType = 'info' | 'success' | 'error' | 'loading';

type ToastQueueEntry = {
  id: string;
  message: string;
  type?: ToastType;
  duration?: number;
};

let toastListener: ((entry: ToastQueueEntry) => void) | null = null;
let toastHider: ((id: string) => void) | null = null;

/**
 * Drop-in replacement for bottom notifications.
 * 
 * Usage:
 *   import { showToast } from '../components/common/ThemedToast';
 *   showToast('Message sent!');
 *   showToast('Sending...', 'loading');
 */
export function showToast(
  message: string,
  type: ToastType = 'info',
  duration: number = 3000
) {
  const id = `${Date.now()}-${Math.random()}`;
  if (toastListener) {
    toastListener({id, message, type, duration});
  }
  return id;
}

export function hideToast(id: string) {
  if (toastHider) {
    toastHider(id);
  }
}

const {width: SCREEN_WIDTH} = Dimensions.get('window');

const ThemedToastProvider: React.FC<{children: React.ReactNode}> = ({
  children,
}) => {
  const [toasts, setToasts] = useState<ToastQueueEntry[]>([]);
  const insets = useSafeAreaInsets();
  const slideAnim = useRef(new Animated.Value(-100)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const currentToast = toasts[0] || null;
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    toastListener = (entry: ToastQueueEntry) => {
      setToasts(prev => [...prev, entry]);
    };
    toastHider = (id: string) => {
      setToasts(prev => prev.filter(t => t.id !== id));
    };
    return () => {
      toastListener = null;
      toastHider = null;
    };
  }, []);

  useEffect(() => {
    if (!currentToast) {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: -100,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
      return;
    }

    // Animate in
    Animated.parallel([
      Animated.spring(slideAnim, {
        toValue: 0,
        useNativeDriver: true,
        damping: 15,
        stiffness: 120,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 250,
        useNativeDriver: true,
      }),
    ]).start();

    // Auto-hide
    if (currentToast.type !== 'loading') {
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
      hideTimerRef.current = setTimeout(() => {
        dismiss();
      }, currentToast.duration || 3000);
    }
  }, [currentToast]);

  const dismiss = useCallback(() => {
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: -100,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setToasts(prev => prev.slice(1));
    });
  }, [opacityAnim, slideAnim]);

  return (
    <>
      {children}
      {currentToast && (
        <View 
          pointerEvents="none"
          style={[
            styles.container, 
            { top: Math.max(Spacing.xl, insets.top + Spacing.sm) }
          ]}
        >
          <Animated.View
            style={[
              styles.toast,
              {
                opacity: opacityAnim,
                transform: [{ translateY: slideAnim }],
              },
            ]}
          >
            <View style={[
              styles.indicator, 
              { backgroundColor: getIndicatorColor(currentToast.type) }
            ]} />
            <Text style={styles.message}>{currentToast.message}</Text>
          </Animated.View>
        </View>
      )}
    </>
  );
};

const getIndicatorColor = (type?: ToastType) => {
  switch (type) {
    case 'success': return Colors.success;
    case 'error': return Colors.error;
    case 'loading': return Colors.accent.purple;
    default: return Colors.accent.blue;
  }
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 9999,
  },
  toast: {
    minWidth: 180,
    maxWidth: SCREEN_WIDTH - 48,
    backgroundColor: 'rgba(30, 30, 40, 0.92)',
    borderRadius: Radius.xl,
    paddingVertical: Spacing.sm + 2,
    paddingHorizontal: Spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.glass.borderBright,
    // Shadow
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 10,
  },
  indicator: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: Spacing.sm + 2,
  },
  message: {
    color: Colors.text.primary,
    fontSize: Fonts.size.md,
    fontWeight: Fonts.weight.semibold,
    letterSpacing: 0.1,
  },
});

export default ThemedToastProvider;
