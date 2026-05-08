import React from 'react';
import {Text, TextInput, View} from 'react-native';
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
  return (
    <View style={styles.fieldWrap}>
      <View style={styles.inputShell}>
        <Text style={styles.label}>{label}</Text>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={Colors.text.tertiary}
          multiline={multiline}
          maxLength={maxLength}
          style={[styles.input, multiline ? styles.multilineInput : null]}
        />
      </View>
      {helperText ? <Text style={styles.helperText}>{helperText}</Text> : null}
    </View>
  );
};
