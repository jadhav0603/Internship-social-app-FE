import React from 'react';
import {Image, Pressable, StyleSheet, Text, View} from 'react-native';
import {SharedContentPayload} from '../../services/chatmessaging/chatApi';
import {Colors} from '../../theme/colors';
import {Fonts} from '../../theme/fonts';
import {GlassCard} from '../common/GlassCard';

interface SharedContentBubbleProps {
  sharedContent: SharedContentPayload;
  onPress: () => void;
}

export const SharedContentBubble: React.FC<SharedContentBubbleProps> = ({
  sharedContent,
  onPress,
}) => {
  const isReel = sharedContent.contentType === 'reel';
  const isProfile = sharedContent.contentType === 'profile';
  const headerAvatarUri = isProfile
    ? sharedContent.profilePhoto ||
      sharedContent.authorAvatar ||
      sharedContent.thumbnailUrl ||
      ''
    : sharedContent.authorAvatar || '';
  const thumbnailUri = isProfile
    ? sharedContent.profilePhoto ||
      sharedContent.authorAvatar ||
      sharedContent.thumbnailUrl ||
      ''
    : sharedContent.thumbnailUrl || '';
  const fallbackLabel = (
    isProfile
      ? sharedContent.name || sharedContent.username || 'P'
      : sharedContent.authorName || 'S'
  )
    .trim()
    .charAt(0)
    .toUpperCase();
  const title = isProfile
    ? sharedContent.name || sharedContent.username || 'Profile'
    : sharedContent.authorName || 'Unknown';
  const description = isProfile
    ? sharedContent.bio?.trim() ||
      (sharedContent.username
        ? `@${sharedContent.username.replace(/^@+/, '')}`
        : 'Shared profile')
    : sharedContent.caption || 'Shared content';
  const contentTypeLabel = isProfile
    ? 'Shared Profile'
    : isReel
    ? 'Shared Reel'
    : 'Shared Post';
  const ctaLabel = isProfile ? 'View Profile →' : `View ${isReel ? 'Reel' : 'Post'} →`;

  return (
    <Pressable onPress={onPress}>
      <GlassCard style={styles.container}>
        <View style={styles.header}>
          {headerAvatarUri ? (
            <Image source={{uri: headerAvatarUri}} style={styles.authorAvatar} />
          ) : (
            <View style={[styles.authorAvatar, styles.avatarFallback]}>
              <Text style={styles.avatarFallbackText}>{fallbackLabel}</Text>
            </View>
          )}
          <Text style={styles.authorName} numberOfLines={1}>
            {title}
          </Text>
        </View>

        <View style={styles.content}>
          <View style={styles.thumbContainer}>
            {thumbnailUri ? (
              <Image source={{uri: thumbnailUri}} style={styles.thumbnail} />
            ) : (
              <View style={[styles.thumbnail, styles.thumbnailFallback]}>
                <Text style={styles.thumbnailFallbackText}>{fallbackLabel}</Text>
              </View>
            )}
            {isReel && (
              <View style={styles.reelBadge}>
                <Text style={styles.badgeText}>▶</Text>
              </View>
            )}
          </View>
          
          <View style={styles.meta}>
            <Text style={styles.contentType}>
              {contentTypeLabel}
            </Text>
            <Text style={styles.caption} numberOfLines={2}>
              {description}
            </Text>
          </View>
        </View>

        <View style={styles.footer}>
          <Text style={styles.ctaText}>{ctaLabel}</Text>
        </View>
      </GlassCard>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  container: {
    width: 240,
    padding: 10,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  authorAvatar: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  avatarFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarFallbackText: {
    color: Colors.text.primary,
    fontSize: 10,
    fontWeight: Fonts.weight.bold,
  },
  authorName: {
    color: Colors.text.primary,
    fontSize: Fonts.size.xs,
    fontWeight: Fonts.weight.semibold,
    marginLeft: 6,
    flex: 1,
  },
  content: {
    flexDirection: 'row',
  },
  thumbContainer: {
    width: 60,
    height: 60,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  thumbnail: {
    width: '100%',
    height: '100%',
  },
  thumbnailFallback: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  thumbnailFallbackText: {
    color: Colors.text.primary,
    fontSize: Fonts.size.lg,
    fontWeight: Fonts.weight.bold,
  },
  reelBadge: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.2)',
  },
  badgeText: {
    color: '#fff',
    fontSize: 18,
  },
  meta: {
    flex: 1,
    marginLeft: 10,
    justifyContent: 'center',
  },
  contentType: {
    color: Colors.text.muted,
    fontSize: 10,
    fontWeight: 'bold',
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  caption: {
    color: Colors.text.primary,
    fontSize: Fonts.size.xs,
    lineHeight: 16,
  },
  footer: {
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.05)',
  },
  ctaText: {
    color: Colors.text.primary,
    fontSize: 11,
    fontWeight: 'bold',
    textAlign: 'center',
    opacity: 0.8,
  },
});
