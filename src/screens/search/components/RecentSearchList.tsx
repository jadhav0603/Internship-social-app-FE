import React, {memo} from 'react';
import {Pressable, Text, View} from 'react-native';
import Svg, {Circle, Line} from 'react-native-svg';

import {RecentSearchItem} from '../../../services/searchService';
import {useTheme} from '../../../context/ThemeContext';
import styles from './searchSections.styles';

type RecentSearchListProps = {
  emptyMessage?: string;
  items: RecentSearchItem[];
  onRemoveItem: (value: string) => void;
  onSelectItem?: (value: string) => void;
};

const RecentClockIcon = ({
  ringColor,
  strokeColor,
  shellColor,
}: {
  ringColor: string;
  strokeColor: string;
  shellColor: string;
}) => (
  <View style={styles.recentIconShell}>
    <View
      style={[
        styles.recentIconOuterRing,
        {borderColor: ringColor, backgroundColor: shellColor},
      ]}
    />
    <Svg fill="none" height={24} viewBox="0 0 24 24" width={24}>
      <Circle
        cx="12"
        cy="12"
        r="8"
        stroke={strokeColor}
        strokeWidth="2.4"
      />
      <Line
        stroke={strokeColor}
        strokeLinecap="round"
        strokeWidth="2.4"
        x1="12"
        x2="12"
        y1="7.8"
        y2="12"
      />
      <Line
        stroke={strokeColor}
        strokeLinecap="round"
        strokeWidth="2.4"
        x1="12"
        x2="8.8"
        y1="12"
        y2="15.2"
      />
    </Svg>
  </View>
);

const RecentSearchListComponent = ({
  emptyMessage = 'Your latest searches will show up here.',
  items,
  onRemoveItem,
  onSelectItem,
}: RecentSearchListProps) => {
  const {isDarkMode} = useTheme();
  const clockStrokeColor = isDarkMode ? '#FFFFFF' : 'rgba(11,13,18,0.82)';
  const clockRingColor = isDarkMode
    ? 'rgba(255,255,255,0.10)'
    : 'rgba(11,13,18,0.16)';
  const clockShellColor = isDarkMode
    ? 'rgba(255,255,255,0.02)'
    : 'rgba(11,13,18,0.03)';
  const closeColor = isDarkMode ? 'rgba(255,255,255,0.58)' : 'rgba(11,13,18,0.46)';

  if (items.length === 0) {
    return <Text style={styles.emptyRecentText}>{emptyMessage}</Text>;
  }

  return (
    <View style={styles.recentList}>
      {items.map(item => {
        const itemKey = `${item.keyword}-${item.searchedAt}`;
        const content = (
          <>
            <RecentClockIcon
              ringColor={clockRingColor}
              strokeColor={clockStrokeColor}
              shellColor={clockShellColor}
            />
            <View style={styles.recentTextBlock}>
              <Text numberOfLines={1} style={styles.recentText}>
                {item.keyword}
              </Text>
            </View>
          </>
        );

        return (
          <View key={itemKey} style={styles.recentRow}>
            {onSelectItem ? (
              <Pressable
                onPress={() => onSelectItem(item.keyword)}
                style={styles.recentContentButton}>
                {content}
              </Pressable>
            ) : (
              <View style={styles.recentContentStatic}>{content}</View>
            )}

            <Pressable
              hitSlop={8}
              onPress={() => onRemoveItem(item.keyword)}
              style={styles.recentRemoveButton}>
              <View style={[styles.recentRemoveLine, {backgroundColor: closeColor}]} />
              <View
                style={[
                  styles.recentRemoveLine,
                  styles.recentRemoveLineReverse,
                  {backgroundColor: closeColor},
                ]}
              />
            </Pressable>
          </View>
        );
      })}
    </View>
  );
};

export const RecentSearchList = memo(RecentSearchListComponent);
