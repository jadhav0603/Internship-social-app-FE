import React, {memo} from 'react';
import {Pressable, TextInput, View} from 'react-native';
import Svg, {Line, Polygon} from 'react-native-svg';
import {colors} from '../../../theme';
import styles from './searchHeader.styles';

type SearchHeaderProps = {
  onChangeQuery: (value: string) => void;
  onClearQuery: () => void;
  onFocus: () => void;
  onGoBack: () => void;
  onBlur: () => void;
  onSearch: () => void;
  isInputFocused: boolean;
  query: string;
};

const FiSendIcon = () => (
  <Svg fill="none" height={18} viewBox="0 0 24 24" width={18}>
    <Line
      stroke={colors.textPrimary}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.8}
      x1="22"
      x2="11"
      y1="2"
      y2="13"
    />
    <Polygon
      points="22 2 15 22 11 13 2 9 22 2"
      stroke={colors.textPrimary}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.8}
    />
  </Svg>
);

const SearchHeaderComponent = ({
  onChangeQuery,
  onClearQuery,
  onFocus,
  onGoBack,
  onBlur,
  onSearch,
  isInputFocused,
  query,
}: SearchHeaderProps) => {
  const hasQuery = query.trim().length > 0;

  return (
    <View style={styles.wrapper}>
      {isInputFocused ? (
        <Pressable hitSlop={10} onPress={onGoBack} style={styles.backButton}>
          <View pointerEvents="none" style={styles.backButtonHalo} />
          <View style={styles.backButtonInner}>
            <View style={styles.backArrowIcon}>
              <View style={styles.backArrowHead} />
              <View style={styles.backArrowShaft} />
            </View>
          </View>
        </Pressable>
      ) : null}

      <View style={[styles.inputShell, hasQuery ? styles.inputShellCondensed : null]}>
        <View style={styles.inputSearchGlyph}>
          <View style={styles.inputSearchCircle} />
          <View style={styles.inputSearchHandle} />
        </View>

        <TextInput
          autoCapitalize="none"
          autoCorrect={false}
          onChangeText={onChangeQuery}
          onBlur={onBlur}
          onFocus={onFocus}
          onSubmitEditing={onSearch}
          placeholder="Search accounts, posts, places, tags"
          placeholderTextColor={colors.textMuted}
          returnKeyType="search"
          selectionColor={colors.accent}
          style={styles.input}
          value={query}
        />

        {hasQuery ? (
          <Pressable hitSlop={8} onPress={onClearQuery} style={styles.clearButton}>
            <View style={styles.clearLine} />
            <View style={[styles.clearLine, styles.clearLineReverse]} />
          </Pressable>
        ) : null}
      </View>

      {hasQuery ? (
        <Pressable hitSlop={10} onPress={onSearch} style={styles.sendButton}>
          <FiSendIcon />
        </Pressable>
      ) : null}
    </View>
  );
};

const SearchHeader = memo(SearchHeaderComponent);

export default SearchHeader;
