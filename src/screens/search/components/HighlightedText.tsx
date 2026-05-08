import React, {memo, useMemo} from 'react';
import {StyleProp, Text, TextStyle} from 'react-native';

import {escapeSearchPattern, normalizeSearchQuery} from '../search.utils';

type HighlightedTextProps = {
  highlightStyle?: StyleProp<TextStyle>;
  numberOfLines?: number;
  query?: string;
  style?: StyleProp<TextStyle>;
  text: string;
};

const HighlightedTextComponent = ({
  highlightStyle,
  numberOfLines,
  query = '',
  style,
  text,
}: HighlightedTextProps) => {
  const parts = useMemo(() => {
    const normalizedQuery = normalizeSearchQuery(query);

    if (!normalizedQuery) {
      return [{value: text, highlighted: false}];
    }

    const matcher = new RegExp(`(${escapeSearchPattern(normalizedQuery)})`, 'ig');

    return text
      .split(matcher)
      .filter(Boolean)
      .map(value => ({
        value,
        highlighted: value.toLowerCase() === normalizedQuery.toLowerCase(),
      }));
  }, [query, text]);

  return (
    <Text numberOfLines={numberOfLines} style={style}>
      {parts.map((part, index) => (
        <Text
          key={`${part.value}-${index}`}
          style={part.highlighted ? highlightStyle : undefined}>
          {part.value}
        </Text>
      ))}
    </Text>
  );
};

export const HighlightedText = memo(HighlightedTextComponent);

