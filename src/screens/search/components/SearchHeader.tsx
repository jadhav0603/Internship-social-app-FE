import React, {memo} from 'react';
import {Pressable, TextInput, View} from 'react-native';
import Svg, {Circle, Line, Polygon} from 'react-native-svg';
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

const MetaSearchIcon = () => (
  <Svg fill="none" height={20} viewBox="0 0 24 24" width={20}>
    <Circle
      cx="10.5"
      cy="10.5"
      r="5.5"
      stroke="rgba(255,255,255,0.72)"
      strokeWidth={1.9}
    />
    <Line
      stroke="rgba(255,255,255,0.72)"
      strokeLinecap="round"
      strokeWidth={1.9}
      x1="14.8"
      x2="19"
      y1="14.8"
      y2="19"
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
          <View style={styles.backArrowIcon}>
            <View style={styles.backArrowHead} />
            <View style={styles.backArrowShaft} />
          </View>
        </Pressable>
      ) : null}

      <View style={[styles.inputShell, hasQuery ? styles.inputShellCondensed : null]}>
        <View style={styles.inputSearchGlyph}>
          <MetaSearchIcon />
        </View>

        <TextInput
          autoCapitalize="none"
          autoCorrect={false}
          onChangeText={onChangeQuery}
          onBlur={onBlur}
          onFocus={onFocus}
          onSubmitEditing={onSearch}
          placeholder="Search with Meta AI"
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
