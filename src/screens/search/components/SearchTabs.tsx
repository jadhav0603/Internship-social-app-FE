import React, {memo, useCallback, useEffect, useRef} from 'react';
import {
  Pressable,
  ScrollView,
  Text,
  View,
  type LayoutChangeEvent,
  type NativeSyntheticEvent,
  type NativeScrollEvent,
} from 'react-native';
import {SearchTabKey, searchTabs} from '../data';
import styles from './searchTabs.styles';

type SearchTabsProps = {
  activeTab: SearchTabKey;
  onSelectTab: (tab: SearchTabKey) => void;
};

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

const SearchTabsComponent = ({activeTab, onSelectTab}: SearchTabsProps) => {
  const scrollViewRef = useRef<ScrollView | null>(null);
  const tabLayoutsRef = useRef<Partial<Record<SearchTabKey, {x: number; width: number}>>>({});
  const viewportWidthRef = useRef(0);
  const contentWidthRef = useRef(0);
  const scrollOffsetRef = useRef(0);

  const scrollActiveTabIntoView = useCallback(
    (tab: SearchTabKey) => {
      const layout = tabLayoutsRef.current[tab];
      const viewportWidth = viewportWidthRef.current;
      const contentWidth = contentWidthRef.current;

      if (!layout || viewportWidth <= 0) {
        return;
      }

      const visibleLeft = scrollOffsetRef.current;
      const visibleRight = visibleLeft + viewportWidth;
      const itemLeft = layout.x;
      const itemRight = layout.x + layout.width;
      const isFullyVisible = itemLeft >= visibleLeft && itemRight <= visibleRight;

      if (isFullyVisible) {
        return;
      }

      const centeredOffset = itemLeft - (viewportWidth - layout.width) / 2;
      const maxOffset = Math.max(contentWidth - viewportWidth, 0);
      const nextOffset = clamp(centeredOffset, 0, maxOffset);

      scrollViewRef.current?.scrollTo({
        animated: true,
        x: nextOffset,
      });
    },
    [],
  );

  useEffect(() => {
    const frameId = requestAnimationFrame(() => {
      scrollActiveTabIntoView(activeTab);
    });

    return () => cancelAnimationFrame(frameId);
  }, [activeTab, scrollActiveTabIntoView]);

  const handleWrapperLayout = useCallback(
    (event: LayoutChangeEvent) => {
      viewportWidthRef.current = event.nativeEvent.layout.width;
      scrollActiveTabIntoView(activeTab);
    },
    [activeTab, scrollActiveTabIntoView],
  );

  const handleContentSizeChange = useCallback(
    (width: number) => {
      contentWidthRef.current = width;
      scrollActiveTabIntoView(activeTab);
    },
    [activeTab, scrollActiveTabIntoView],
  );

  const handleScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    scrollOffsetRef.current = event.nativeEvent.contentOffset.x;
  }, []);

  const handleTabLayout = useCallback(
    (tab: SearchTabKey, event: LayoutChangeEvent) => {
      const {width, x} = event.nativeEvent.layout;
      const currentLayout = tabLayoutsRef.current[tab];

      if (currentLayout?.width === width && currentLayout.x === x) {
        return;
      }

      tabLayoutsRef.current[tab] = {width, x};

      if (tab === activeTab) {
        scrollActiveTabIntoView(tab);
      }
    },
    [activeTab, scrollActiveTabIntoView],
  );

  const handlePressTab = useCallback(
    (tab: SearchTabKey) => {
      onSelectTab(tab);

      requestAnimationFrame(() => {
        scrollActiveTabIntoView(tab);
      });
    },
    [onSelectTab, scrollActiveTabIntoView],
  );

  return (
    <View style={styles.wrapper} onLayout={handleWrapperLayout}>
      <ScrollView
        ref={scrollViewRef}
        horizontal
        bounces={false}
        contentContainerStyle={styles.contentContainer}
        decelerationRate="fast"
        onContentSizeChange={handleContentSizeChange}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        showsHorizontalScrollIndicator={false}>
        {searchTabs.map(tab => {
          const active = tab === activeTab;

          return (
            <Pressable
              key={tab}
              onLayout={event => handleTabLayout(tab, event)}
              onPress={() => handlePressTab(tab)}
              style={[styles.tab, active ? styles.tabActive : null]}>
              <Text style={[styles.tabText, active ? styles.tabTextActive : null]}>{tab}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
};

const SearchTabs = memo(SearchTabsComponent);

export default SearchTabs;
