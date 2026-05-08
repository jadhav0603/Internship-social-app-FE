import React, {memo} from 'react';
import {Pressable, Text, View} from 'react-native';
import {SearchTabKey, searchTabs} from '../data';
import styles from './searchTabs.styles';

type SearchTabsProps = {
  activeTab: SearchTabKey;
  onSelectTab: (tab: SearchTabKey) => void;
};

const SearchTabsComponent = ({activeTab, onSelectTab}: SearchTabsProps) => {
  return (
    <View style={styles.wrapper}>
      {searchTabs.map(tab => {
        const active = tab === activeTab;

        return (
          <Pressable
            key={tab}
            onPress={() => onSelectTab(tab)}
            style={[styles.tab, active ? styles.tabActive : null]}>
            <Text style={[styles.tabText, active ? styles.tabTextActive : null]}>{tab}</Text>
          </Pressable>
        );
      })}
    </View>
  );
};

const SearchTabs = memo(SearchTabsComponent);

export default SearchTabs;
