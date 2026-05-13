import React from 'react';
import {Text, TextInput, View} from 'react-native';
import {useTheme} from '../../../context/ThemeContext';
import {Colors} from '../../../theme';
import {editProfileInputStyles as styles} from './EditProfileInput.style';

type EditProfileInputProps = {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  multiline?: boolean;
  maxLength?: number;
  helperText?: string;
};

export const EditProfileInput: React.FC<EditProfileInputProps> = ({
  label,
  value,
  onChangeText,
  placeholder,
  multiline = false,
  maxLength,
  helperText,
}) => {
  const {isDarkMode} = useTheme();

  return (
    <View style={styles.fieldWrap}>
      <View style={[styles.inputShell, !isDarkMode ? styles.inputShellLight : null]}>
        <Text style={[styles.label, !isDarkMode ? styles.labelLight : null]}>{label}</Text>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={Colors.text.tertiary}
          multiline={multiline}
          maxLength={maxLength}
          style={[
            styles.input,
            !isDarkMode ? styles.inputLight : null,
            multiline ? styles.multilineInput : null,
          ]}
        />
      </View>
      {helperText ? (
        <Text style={[styles.helperText, !isDarkMode ? styles.helperTextLight : null]}>
          {helperText}
        </Text>
      ) : null}
    </View>
  );
};
