// ─────────────────────────────────────────────
//  StoriesRow — Horizontal stories scroll
// ─────────────────────────────────────────────
import React, { useCallback } from 'react';
import { FlatList, StyleSheet, View, ListRenderItem } from 'react-native';
import { Story }        from '../../types';
import { StoryCircle }  from './StoryCircle';
import { Spacing }      from '../../theme/spacing';

interface StoriesRowProps {
  stories: Story[];
}

const ItemSeparator = () => <View style={styles.separator} />;

export const StoriesRow: React.FC<StoriesRowProps> = ({ stories }) => {
  const renderItem: ListRenderItem<Story> = useCallback(
    ({ item }) => (
      <StoryCircle
        story={item}
        onPress={(s) => console.log('Open story:', s.user.username)}
      />
    ),
    [],
  );

  const keyExtractor = useCallback((item: Story) => item.id, []);

  return (
    <View style={styles.wrapper}>
      <FlatList
        data={stories}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.content}
        ItemSeparatorComponent={ItemSeparator}
        // Performance
        removeClippedSubviews
        maxToRenderPerBatch={6}
        windowSize={5}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 6,
  },
  content: {
    paddingHorizontal: Spacing.screenPadding,
    paddingVertical:   Spacing.sm,
  },
  separator: {
    width: 10,
  },
});
