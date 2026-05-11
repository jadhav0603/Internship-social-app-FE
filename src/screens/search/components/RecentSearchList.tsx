import React, {memo} from 'react';
import {Pressable, Text, View} from 'react-native';
import Svg, {Circle, Line} from 'react-native-svg';

import {RecentSearchItem} from '../../../services/searchService';
import styles from './searchSections.styles';

type RecentSearchListProps = {
  emptyMessage?: string;
  items: RecentSearchItem[];
  onRemoveItem: (value: string) => void;
  onSelectItem?: (value: string) => void;
};

const RecentClockIcon = () => (
  <View style={styles.recentIconShell}>
    <View style={styles.recentIconOuterRing} />
    <Svg fill="none" height={24} viewBox="0 0 24 24" width={24}>
      <Circle
        cx="12"
        cy="12"
        r="8"
        stroke="white"
        strokeWidth="2.4"
      />
      <Line
        stroke="white"
        strokeLinecap="round"
        strokeWidth="2.4"
        x1="12"
        x2="12"
        y1="7.8"
        y2="12"
      />
      <Line
        stroke="white"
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
  if (items.length === 0) {
    return <Text style={styles.emptyRecentText}>{emptyMessage}</Text>;
  }

  return (
    <View style={styles.recentList}>
      {items.map(item => {
        const itemKey = `${item.keyword}-${item.searchedAt}`;
        const content = (
          <>
            <RecentClockIcon />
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
              <View style={styles.recentRemoveLine} />
              <View
                style={[styles.recentRemoveLine, styles.recentRemoveLineReverse]}
              />
            </Pressable>
          </View>
        );
      })}
    </View>
  );
};

export const RecentSearchList = memo(RecentSearchListComponent);
