import React from 'react';
import {Pressable, Text, View} from 'react-native';
import {GridTabIcon, ImageTabIcon, VideoTabIcon} from './ProfileIcons';
import {profileTabsStyles as styles} from './ProfileTabs.style';

export type ProfileTabKey = 'posts' | 'images' | 'videos';

export const PROFILE_TABS: Array<{key: ProfileTabKey; label: string}> = [
  {key: 'posts', label: 'Posts'},
  {key: 'images', label: 'Images'},
  {key: 'videos', label: 'Videos'},
];

type ProfileTabsProps = {
  activeTab: ProfileTabKey;
  onChangeTab: (tab: ProfileTabKey) => void;
};

const renderIcon = (tab: ProfileTabKey, active: boolean) => {
  if (tab === 'posts') {
    return <GridTabIcon active={active} />;
  }

  if (tab === 'images') {
    return <ImageTabIcon active={active} />;
  }

  if (tab === 'videos') {
    return <VideoTabIcon active={active} />;
  }

  return <GridTabIcon active={active} />;
};

export const ProfileTabs: React.FC<ProfileTabsProps> = ({activeTab, onChangeTab}) => {
  return (
    <View style={styles.tabsRow}>
      {PROFILE_TABS.map(tab => {
        const active = activeTab === tab.key;

        return (
          <Pressable
            key={tab.key}
            style={[styles.tabButton, active ? styles.tabButtonActive : null]}
            onPress={() => onChangeTab(tab.key)}>
            {renderIcon(tab.key, active)}
            <Text style={[styles.tabLabel, active ? styles.tabLabelActive : null]}>
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
};
