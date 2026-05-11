// ─────────────────────────────────────────────
//  StoryCircle — Individual story avatar
//  Animations via React Native built-in Animated
// ─────────────────────────────────────────────
import React, { useCallback, useRef } from 'react';
import {
  View, Text, Image, TouchableOpacity, StyleSheet, Animated,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { Story }     from '../../types';
import { Colors }    from '../../theme/colors';
import { Fonts }     from '../../theme/fonts';
import { Gradients } from '../../theme/gradients';

interface StoryCircleProps {
  story:   Story;
  onPress: (story: Story) => void;
}

const DEFAULT_AVATAR = 'https://abs.twimg.com/sticky/default_profile_images/default_profile_400x400.png';

export const StoryCircle: React.FC<StoryCircleProps> = ({ story, onPress }) => {
  const scale = useRef(new Animated.Value(1)).current;

  const handlePressIn = useCallback(() => {
    Animated.spring(scale, {
      toValue: 0.90, useNativeDriver: true,
      damping: 15, stiffness: 300,
    } as any).start();
  }, [scale]);

  const handlePressOut = useCallback(() => {
    Animated.spring(scale, {
      toValue: 1, useNativeDriver: true,
      damping: 12, stiffness: 250,
    } as any).start();
  }, [scale]);

  const isOwn = story.isOwn;
  const avatarUri = story.user.avatarUrl || DEFAULT_AVATAR;

  return (
    <Animated.View style={[styles.wrapper, { transform: [{ scale }] }]}>
      <TouchableOpacity
        onPress={() => onPress(story)}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={1}
        style={styles.touchable}
      >
        {/* ── Avatar Image directly ── */}
        <View>
          <View style={[styles.avatarContainer, isOwn && styles.avatarContainerOwn]}>
            <Image source={{ uri: avatarUri }} style={styles.avatar} />
          </View>
          
          {isOwn && (
            <LinearGradient
              colors={Gradients.addStory as unknown as string[]}
              style={styles.addBadge}
            >
              <Text style={styles.addIcon}>+</Text>
            </LinearGradient>
          )}
        </View>

        {/* ── Username ── */}
        <Text style={styles.username} numberOfLines={1}>
          {isOwn ? 'Your Story' : story.user.username}
        </Text>
      </TouchableOpacity>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  wrapper:   { alignItems: 'center', width: 80 },
  touchable: { alignItems: 'center', gap: 6 },

  avatarContainer: {
    width:        64,
    height:       64,
    borderRadius: 32,
    overflow:     'hidden',
    backgroundColor: Colors.bg.tertiary,
    borderWidth: 2.5,
    borderColor: 'rgba(239, 234, 234, 1)',
  },
  avatarContainerOwn: {
    borderWidth: 0,
  },
  avatar: { flex: 1, width: undefined, height: undefined },

  addBadge: {
    position: 'absolute', bottom: 2, right: 2,
    width: 20, height: 20, borderRadius: 10,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: '#8e8ea3ff',
  },
  addIcon: {
    color: Colors.white, fontSize: 13,
    fontWeight: Fonts.weight.bold, lineHeight: 16, marginTop: -1,
  },
  username: {
    color: Colors.text.secondary, fontSize: Fonts.size.xs,
    fontWeight: Fonts.weight.medium, textAlign: 'center', maxWidth: 76,
  },
});
