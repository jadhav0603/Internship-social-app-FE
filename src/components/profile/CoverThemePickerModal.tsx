import React from 'react';
import {Modal, Pressable, Text, View} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Svg, {Path} from 'react-native-svg';
import {
  COVER_THEME_PRESETS,
  type CoverThemeId,
  type CoverThemePreset,
} from '../../theme/coverThemes';
import {coverThemePickerStyles as styles} from './CoverThemePickerModal.style';

type CoverThemePickerModalProps = {
  visible: boolean;
  selectedThemeId?: string | null;
  disabled?: boolean;
  onClose: () => void;
  onSelectTheme: (theme: CoverThemePreset) => void;
};

const CheckIcon: React.FC<{active?: boolean}> = ({active = false}) => (
  <Svg width={12} height={12} viewBox="0 0 24 24" fill="none">
    <Path
      d="M5 12.5L9.2 16.7L19 7"
      stroke={active ? '#111827' : '#FFFFFF'}
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const getThemeLabel = (themeId: CoverThemeId) =>
  themeId
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, char => char.toUpperCase());

export const CoverThemePickerModal: React.FC<CoverThemePickerModalProps> = ({
  visible,
  selectedThemeId,
  disabled = false,
  onClose,
  onSelectTheme,
}) => (
  <Modal
    visible={visible}
    transparent
    animationType="fade"
    onRequestClose={onClose}>
    <View style={styles.overlay}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={styles.sheet}>
        <View style={styles.handle} />
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>Cover Theme</Text>
            <Text style={styles.title}>Choose your gradient</Text>
            <Text style={styles.subtitle}>
              Pick a preset for your profile cover. Uploading a photo will replace it automatically.
            </Text>
          </View>
          <Pressable hitSlop={10} onPress={onClose} style={styles.closeButton}>
            <Text style={styles.closeButtonText}>X</Text>
          </Pressable>
        </View>

        <View style={styles.grid}>
          {COVER_THEME_PRESETS.map(theme => {
            const isActive = theme.id === selectedThemeId;

            return (
              <Pressable
                key={theme.id}
                style={[
                  styles.card,
                  isActive ? styles.cardActive : null,
                  disabled ? styles.cardDisabled : null,
                ]}
                disabled={disabled}
                onPress={() => onSelectTheme(theme)}>
                <LinearGradient
                  colors={[...theme.colors]}
                  start={{x: 0, y: 0}}
                  end={{x: 1, y: 1}}
                  style={styles.preview}>
                  <View style={styles.previewTopRow}>
                    <View style={styles.previewBadge}>
                      <Text style={styles.previewBadgeText}>{getThemeLabel(theme.id as CoverThemeId)}</Text>
                    </View>
                    <View
                      style={[
                        styles.checkWrap,
                        isActive ? styles.checkWrapActive : null,
                      ]}>
                      <CheckIcon active={isActive} />
                    </View>
                  </View>

                  <View style={styles.swatchRow}>
                    <View style={styles.swatch} />
                    <View style={styles.swatch} />
                    <View style={styles.swatch} />
                  </View>
                </LinearGradient>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  </Modal>
);
