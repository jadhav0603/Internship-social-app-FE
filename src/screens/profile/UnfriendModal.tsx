import React from 'react';
import {
  ActivityIndicator,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Svg, {Circle, Path} from 'react-native-svg';
import {Colors, Fonts, spacing} from '../../theme';

type UnfriendModalProps = {
  visible: boolean;
  displayName: string;
  processing: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

const UserRemoveIcon = () => (
  <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
    <Path
      d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"
      stroke={Colors.accent.pink}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Circle
      cx={8.5}
      cy={7}
      r={4}
      stroke={Colors.accent.pink}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M18 11h6"
      stroke={Colors.accent.pink}
      strokeWidth={2}
      strokeLinecap="round"
    />
  </Svg>
);

export const UnfriendModal: React.FC<UnfriendModalProps> = ({
  visible,
  displayName,
  processing,
  onCancel,
  onConfirm,
}) => {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onCancel}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <View style={styles.iconWrap}>
            <View style={styles.iconBg}>
              <UserRemoveIcon />
            </View>
          </View>

          <Text style={styles.title}>Unfriend</Text>

          <Text style={styles.body}>
            Are you sure you want to remove{' '}
            <Text style={styles.highlight}>{displayName}</Text> from your
            friends?
          </Text>

          <View style={styles.actions}>
            <TouchableOpacity
              style={styles.cancelBtn}
              onPress={onCancel}
              disabled={processing}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.confirmBtn,
                processing ? styles.confirmBtnDisabled : null,
              ]}
              onPress={onConfirm}
              disabled={processing}>
              {processing ? (
                <ActivityIndicator color={Colors.bg.primary} size="small" />
              ) : (
                <Text style={styles.confirmText}>Unfriend</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.78)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    zIndex: 999,
    elevation: 999,
  },
  card: {
    width: '100%',
    maxWidth: 340,
    borderRadius: 28,
    backgroundColor: Colors.bg.primary,
    borderWidth: 1,
    borderColor: Colors.glass.borderBright,
    paddingHorizontal: spacing.lg,
    paddingTop: 28,
    paddingBottom: 24,
    alignItems: 'center',
    zIndex: 1000,
    elevation: 1000,
  },
  iconWrap: {
    marginBottom: spacing.md,
  },
  iconBg: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,107,157,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,107,157,0.24)',
  },
  title: {
    color: Colors.text.primary,
    fontSize: Fonts.size.xl,
    fontWeight: Fonts.weight.bold,
    marginBottom: spacing.xs,
  },
  body: {
    color: Colors.text.secondary,
    fontSize: Fonts.size.base,
    lineHeight: 22,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  highlight: {
    color: Colors.text.primary,
    fontWeight: Fonts.weight.bold,
  },
  actions: {
    width: '100%',
    flexDirection: 'row',
    gap: spacing.sm,
  },
  cancelBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.glass.surfaceLight,
    borderWidth: 1,
    borderColor: Colors.glass.borderBright,
  },
  cancelText: {
    color: Colors.text.primary,
    fontSize: Fonts.size.base,
    fontWeight: Fonts.weight.bold,
  },
  confirmBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.text.primary,
  },
  confirmBtnDisabled: {
    opacity: 0.6,
  },
  confirmText: {
    color: Colors.bg.primary,
    fontSize: Fonts.size.base,
    fontWeight: Fonts.weight.bold,
  },
});
