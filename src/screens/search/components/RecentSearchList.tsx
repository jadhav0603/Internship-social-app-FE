import React, {memo} from 'react';
import {Pressable, Text, View} from 'react-native';

import styles from './searchSections.styles';

type RecentSearchListProps = {
  emptyMessage?: string;
  items: string[];
  onRemoveItem: (value: string) => void;
  onSelectItem?: (value: string) => void;
};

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
        const content = (
          <>
            <Text style={styles.recentIcon}>o</Text>
            <Text numberOfLines={1} style={styles.recentText}>
              {item}
            </Text>
          </>
        );

        return (
          <View key={item} style={styles.recentRow}>
            {onSelectItem ? (
              <Pressable
                onPress={() => onSelectItem(item)}
                style={styles.recentContentButton}>
                {content}
              </Pressable>
            ) : (
              <View style={styles.recentContentStatic}>{content}</View>
            )}

            <Pressable
              hitSlop={8}
              onPress={() => onRemoveItem(item)}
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
