import React, {memo} from 'react';
import {Pressable, TextInput, View} from 'react-native';
import {colors} from '../../../theme';
import styles from './searchHeader.styles';

type SearchHeaderProps = {
  onChangeQuery: (value: string) => void;
  onClearQuery: () => void;
  onGoBack: () => void;
  onSearch: () => void;
  query: string;
};

const SearchHeaderComponent = ({
  onChangeQuery,
  onClearQuery,
  onGoBack,
  onSearch,
  query,
}: SearchHeaderProps) => {
  const hasQuery = query.trim().length > 0;

  return (
    <View style={styles.wrapper}>
      <Pressable hitSlop={10} onPress={onGoBack} style={styles.iconButton}>
        <View style={styles.backGlyph} />
      </Pressable>

      <View style={[styles.inputShell, hasQuery ? styles.inputShellCondensed : null]}>
        <TextInput
          autoCapitalize="none"
          autoCorrect={false}
          onChangeText={onChangeQuery}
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
        <Pressable hitSlop={10} onPress={onSearch} style={styles.iconButton}>
          <View style={styles.searchGlyph}>
            <View style={styles.searchCircle} />
            <View style={styles.searchHandle} />
          </View>
        </Pressable>
      ) : null}
    </View>
  );
};

const SearchHeader = memo(SearchHeaderComponent);

export default SearchHeader;
