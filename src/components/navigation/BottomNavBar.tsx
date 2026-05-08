// ─────────────────────────────────────────────
//  BottomNavBar — Floating glassmorphism nav
//  Animations via React Native built-in Animated
// ─────────────────────────────────────────────
import React, { useCallback, useEffect, useRef } from 'react';
import {
  View, TouchableOpacity, StyleSheet, Dimensions, Animated,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { BlurView } from '@react-native-community/blur';
import Svg, { Path, Circle, Rect } from 'react-native-svg';
import LinearGradient from 'react-native-linear-gradient';
import { useFeedStore } from '../../store/feedStore';
import { useReelsStore } from '../../store/reelsStore';
import { reelsApi } from '../../api/reelsApi';
import { RootStackParamList } from '../../navigation/RootNavigator';
import { Colors }      from '../../theme/colors';
import { Gradients }   from '../../theme/gradients';
import { NAV }         from '../../global/constants';

const SCREEN_W = Dimensions.get('window').width;

// ── SVG Icons ──────────────────────────────────
const HomeIcon: React.FC<{ active: boolean }> = ({ active }) => (
  <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
    <Path d="M3 9.5L12 3l9 6.5V20a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V9.5z"
      fill={active ? Colors.accent.purple : 'none'}
      stroke={active ? Colors.accent.purple : Colors.text.tertiary} strokeWidth={1.8} strokeLinejoin="round" />
    <Path d="M9 21V12h6v9" stroke={active ? Colors.white : Colors.text.tertiary} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const SearchIcon: React.FC<{ active: boolean }> = ({ active }) => (
  <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
    <Circle cx="11" cy="11" r="7" stroke={active ? Colors.accent.purple : Colors.text.tertiary} strokeWidth={1.8} />
    <Path d="M16.5 16.5L21 21" stroke={active ? Colors.accent.purple : Colors.text.tertiary} strokeWidth={1.9} strokeLinecap="round" />
  </Svg>
);

const ReelsIcon: React.FC<{ active: boolean }> = ({ active }) => (
  <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
    <Rect x="2" y="2" width="20" height="20" rx="4" stroke={active ? Colors.accent.purple : Colors.text.tertiary} strokeWidth={1.8} />
    <Path d="M9.5 8.5l7 3.5-7 3.5V8.5z" fill={active ? Colors.accent.purple : Colors.text.tertiary} />
  </Svg>
);

const ProfileIcon: React.FC<{ active: boolean }> = ({ active }) => (
  <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="8" r="4" stroke={active ? Colors.accent.purple : Colors.text.tertiary} strokeWidth={1.8} />
    <Path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" stroke={active ? Colors.accent.purple : Colors.text.tertiary} strokeWidth={1.8} strokeLinecap="round" />
  </Svg>
);

// ── Tab button with press animation ───────────
interface TabButtonProps {
  active:   boolean;
  onPress:  () => void;
  children: React.ReactNode;
  isAdd?:   boolean;
}

const TabButton: React.FC<TabButtonProps> = ({ active, onPress, children, isAdd }) => {
  const scale = useRef(new Animated.Value(1)).current;

  const pressIn  = useCallback(() => {
    Animated.spring(scale, { toValue: 0.86, useNativeDriver: true } as any).start();
  }, [scale]);
  const pressOut = useCallback(() => {
    Animated.spring(scale, { toValue: 1,    useNativeDriver: true } as any).start();
  }, [scale]);

  if (isAdd) {
    return (
      <TouchableOpacity style={styles.tabBtn} onPress={onPress}
        onPressIn={pressIn} onPressOut={pressOut} activeOpacity={1}>
        <Animated.View style={{ transform: [{ scale }] }}>
          {children}
        </Animated.View>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity style={styles.tabBtn} onPress={onPress}
      onPressIn={pressIn} onPressOut={pressOut} activeOpacity={1}>
      <Animated.View style={[styles.tabInner, { transform: [{ scale }] }]}>
        {children}
        {active && <View style={styles.activeDot} />}
      </Animated.View>
    </TouchableOpacity>
  );
};

// ── Main NavBar ────────────────────────────────
export const BottomNavBar: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute();
  const { setActiveTab } = useFeedStore();
  const { reels, setReels } = useReelsStore();
  const prefetchingReelsRef = useRef(false);
  const prefetchedReelsRef = useRef(false);

  const prefetchReels = useCallback(async () => {
    if (prefetchedReelsRef.current || reels.length > 0 || prefetchingReelsRef.current) return;

    prefetchingReelsRef.current = true;
    prefetchedReelsRef.current = true;

    try {
      const response = await reelsApi.getFeed(1, 10);
      if (response && Array.isArray(response.data)) {
        setReels(response.data);
      }
    } catch {
      // Keep background prefetch silent; the reels screen handles visible errors.
    } finally {
      prefetchingReelsRef.current = false;
    }
  }, [reels.length, setReels]);

  useEffect(() => {
    prefetchReels();
  }, [prefetchReels]);

  const handlePress = (name: keyof RootStackParamList) => {
    setActiveTab(name);
    if (name === 'Reels') {
      prefetchReels();
    }
    if (route.name !== name) {
      navigation.navigate(name as any);
    }
  };

  return (
    <View style={styles.container} pointerEvents="box-none">
      <View style={styles.navBar}>
        {/* True Glass Blur */}
        <BlurView
          style={StyleSheet.absoluteFill}
          blurType="dark"
          blurAmount={25}
          reducedTransparencyFallbackColor="#12121A"
        />

        {/* Glossy overlay */}
        <LinearGradient
          colors={['rgba(255,255,255,0.08)', 'rgba(255,255,255,0.01)']}
          style={styles.navGloss}
        />

        {/* Home */}
        <TabButton active={route.name === 'Home'} onPress={() => handlePress('Home')}>
          <HomeIcon active={route.name === 'Home'} />
        </TabButton>

        {/* Search */}
        <TabButton active={route.name === 'Search'} onPress={() => handlePress('Search')}>
          <SearchIcon active={route.name === 'Search'} />
        </TabButton>

        {/* Add — centre gradient button */}
        <TabButton active={false} onPress={() => navigation.navigate('CreatePost')} isAdd>
          <LinearGradient
            colors={Gradients.addButton as unknown as string[]}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
            style={styles.addGradient}
          >
            <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
              <Path d="M12 5v14M5 12h14" stroke={Colors.white} strokeWidth={2.2} strokeLinecap="round" />
            </Svg>
          </LinearGradient>
        </TabButton>

        {/* Reels */}
        <TabButton active={route.name === 'Reels'} onPress={() => handlePress('Reels')}>
          <ReelsIcon active={route.name === 'Reels'} />
        </TabButton>

        {/* Profile */}
        <TabButton active={route.name === 'Profile'} onPress={() => handlePress('Profile')}>
          <ProfileIcon active={route.name === 'Profile'} />
        </TabButton>

      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute', bottom: NAV.bottomOffset, left: 0, right: 0,
    alignItems: 'center',
  },
  navBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around',
    width: SCREEN_W - 48, height: NAV.height, borderRadius: 34,
    backgroundColor: 'transparent',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.10)',
    overflow: 'hidden',
    shadowColor: '#000', shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.50, shadowRadius: 24, elevation: 20,
    paddingHorizontal: 8,
  },
  navGloss: {
    ...StyleSheet.absoluteFill,
    borderRadius: 34,
  },
  tabBtn: { flex: 1, height: '100%', alignItems: 'center', justifyContent: 'center' },
  tabInner: { alignItems: 'center', justifyContent: 'center', gap: 4 },
  activeDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: Colors.accent.purple },
  addGradient: {
    width: 52, height: 52, borderRadius: 16,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: Colors.accent.purple,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.55, shadowRadius: 12, elevation: 10,
  },
});
