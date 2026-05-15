import React, {memo, useCallback, useMemo, useRef} from 'react';
import {
  Animated,
  Dimensions,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import {BottomTabBarProps} from '@react-navigation/bottom-tabs';
import {useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {BlurView} from '@react-native-community/blur';
import LinearGradient from 'react-native-linear-gradient';
import Svg, {Circle, Path, Rect} from 'react-native-svg';

import {
  AppTabParamList,
  RootStackParamList,
} from '../../navigation/RootNavigator';
import {NAV} from '../../global/constants';
import {Colors} from '../../theme/colors';
import {Gradients} from '../../theme/gradients';
import {useFeedStore} from '../../store/feedStore';
import {useKeyboardVisibility} from '../../hooks/useKeyboardVisibility';
import {useTheme} from '../../context/ThemeContext';

const SCREEN_W = Dimensions.get('window').width;

/* ───────────── Icons ───────────── */

const HomeIcon: React.FC<{active: boolean}> = ({active}) => (
  <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
    <Path
      d="M3 9.5L12 3l9 6.5V20a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V9.5z"
      fill={active ? Colors.accent.purple : 'none'}
      stroke={active ? Colors.accent.purple : Colors.text.tertiary}
      strokeWidth={1.8}
      strokeLinejoin="round"
    />
    <Path
      d="M9 21V12h6v9"
      stroke={active ? Colors.white : Colors.text.tertiary}
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const SearchIcon: React.FC<{active: boolean}> = ({active}) => (
  <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
    <Circle
      cx="11"
      cy="11"
      r="7"
      stroke={active ? Colors.accent.purple : Colors.text.tertiary}
      strokeWidth={1.8}
    />
    <Path
      d="M16.5 16.5L21 21"
      stroke={active ? Colors.accent.purple : Colors.text.tertiary}
      strokeWidth={1.9}
      strokeLinecap="round"
    />
  </Svg>
);

const ReelsIcon: React.FC<{active: boolean}> = ({active}) => (
  <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
    <Rect
      x="2"
      y="2"
      width="20"
      height="20"
      rx="4"
      stroke={active ? Colors.accent.purple : Colors.text.tertiary}
      strokeWidth={1.8}
    />
    <Path
      d="M9.5 8.5l7 3.5-7 3.5V8.5z"
      fill={active ? Colors.accent.purple : Colors.text.tertiary}
    />
  </Svg>
);

const ProfileIcon: React.FC<{active: boolean}> = ({active}) => (
  <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
    <Circle
      cx="12"
      cy="8"
      r="4"
      stroke={active ? Colors.accent.purple : Colors.text.tertiary}
      strokeWidth={1.8}
    />
    <Path
      d="M4 20c0-4 3.6-7 8-7s8 3 8 7"
      stroke={active ? Colors.accent.purple : Colors.text.tertiary}
      strokeWidth={1.8}
      strokeLinecap="round"
    />
  </Svg>
);

/* ───────────── Tab Button ───────────── */

type TabButtonProps = {
  active: boolean;
  children: React.ReactNode;
  isAdd?: boolean;
  onPress: () => void;
};

const TabButton: React.FC<TabButtonProps> = memo(
  ({active, children, isAdd, onPress}) => {
    const scale = useRef(new Animated.Value(1)).current;

    const runSpring = useCallback(
      (toValue: number) => {
        Animated.spring(scale, {
          toValue,
          useNativeDriver: true,
          damping: 18,
          stiffness: 260,
          mass: 0.7,
        } as never).start();
      },
      [scale],
    );

    return (
      <TouchableOpacity
        style={styles.tabBtn}
        onPress={onPress}
        onPressIn={() => runSpring(0.92)}
        onPressOut={() => runSpring(1)}
        activeOpacity={1}>
        <Animated.View
          style={[!isAdd && styles.tabInner, {transform: [{scale}]}]}>
          {children}
          {!isAdd && active ? <View style={styles.activeDot} /> : null}
        </Animated.View>
      </TouchableOpacity>
    );
  },
);

/* ───────────── Bottom Nav ───────────── */

export const BottomNavBar: React.FC<BottomTabBarProps> = ({
  state,
  navigation,
}) => {
  const {isDarkMode, themeMode} = useTheme();
  const rootNavigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const activeRouteName = state.routes[state.index]
    ?.name as keyof AppTabParamList;

  const {setActiveTab} = useFeedStore();
  const isKeyboardVisible = useKeyboardVisibility();

  const handlePress = useCallback(
    (name: keyof AppTabParamList) => {
      if (!navigation || !state) return;

      const route = state.routes.find(r => r.name === name);

      const event = navigation.emit({
        type: 'tabPress',
        target: route?.key,
        canPreventDefault: true,
      });

      if (activeRouteName !== name && !event.defaultPrevented) {
        navigation.navigate(name);
      }

      setActiveTab(name);
    },
    [activeRouteName, navigation, setActiveTab, state],
  );

  const navBarStyle = useMemo(
    () => [
      styles.navBar,
      !isDarkMode
        ? {
            borderColor: 'rgba(173,185,205,0.55)',
            backgroundColor: 'rgba(238,243,250,0.72)',
            shadowColor: 'rgba(148,163,184,0.34)',
            shadowOpacity: 0.24,
          }
        : null,
    ],
    [isDarkMode],
  );

  const navGlossColors = useMemo(
    () =>
      isDarkMode
        ? ['rgba(255,255,255,0.07)', 'rgba(255,255,255,0.015)']
        : ['rgba(250,253,255,0.78)', 'rgba(231,239,250,0.34)'],
    [isDarkMode],
  );

  if (
    !navigation ||
    !state?.routes?.length ||
    !activeRouteName ||
    isKeyboardVisible
  ) {
    return null;
  }

  return (
    <View key={themeMode} style={styles.container} pointerEvents="box-none">
      <View style={navBarStyle}>
        <BlurView
          style={StyleSheet.absoluteFill}
          blurType={isDarkMode ? 'dark' : 'light'}
          blurAmount={isDarkMode ? 18 : 22}
          reducedTransparencyFallbackColor={isDarkMode ? '#12121A' : '#EEF2F8'}
        />

        <LinearGradient colors={navGlossColors} style={styles.navGloss} />

        <TabButton
          active={activeRouteName === 'Home'}
          onPress={() => handlePress('Home')}>
          <HomeIcon active={activeRouteName === 'Home'} />
        </TabButton>

        <TabButton
          active={activeRouteName === 'Search'}
          onPress={() => handlePress('Search')}>
          <SearchIcon active={activeRouteName === 'Search'} />
        </TabButton>

        <TabButton
          active={false}
          isAdd
          onPress={() => rootNavigation.navigate('CreatePost')}>
          <LinearGradient
            colors={Gradients.addButton as unknown as string[]}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 1}}
            style={styles.addGradient}>
            <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
              <Path
                d="M12 5v14M5 12h14"
                stroke={Colors.white}
                strokeWidth={2.2}
                strokeLinecap="round"
              />
            </Svg>
          </LinearGradient>
        </TabButton>

        <TabButton
          active={activeRouteName === 'Reels'}
          onPress={() => handlePress('Reels')}>
          <ReelsIcon active={activeRouteName === 'Reels'} />
        </TabButton>

        <TabButton
          active={activeRouteName === 'Profile'}
          onPress={() => handlePress('Profile')}>
          <ProfileIcon active={activeRouteName === 'Profile'} />
        </TabButton>
      </View>
    </View>
  );
};

/* ───────────── Styles ───────────── */

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: NAV.bottomOffset,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  navBar: {
    width: SCREEN_W - 48,
    height: NAV.height,
    borderRadius: 34,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    overflow: 'hidden',
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    backgroundColor: 'rgba(16,16,24,0.42)',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: -4},
    shadowOpacity: 0.32,
    shadowRadius: 18,
    elevation: 14,
  },
  navGloss: {
    ...StyleSheet.absoluteFill,
    borderRadius: 34,
  },
  tabBtn: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{translateY: -2}],
  },
  tabInner: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  activeDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.accent.purple,
  },
  addGradient: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{translateY: -2}],
    shadowColor: Colors.accent.purple,
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 8,
  },
});