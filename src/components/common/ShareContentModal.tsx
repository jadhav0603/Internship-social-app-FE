import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  ActivityIndicator,
  Animated,
  FlatList,
  Image,
  Modal,
  PanResponder,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Svg, {Path} from 'react-native-svg';
import {
  fetchChatUsers,
  shareContentToChats,
  type SharedContentPayload,
} from '../../services/chatmessaging/chatApi';
import {showToast, hideToast} from './ThemedToast';
import {Colors} from '../../theme/colors';
import {Fonts} from '../../theme/fonts';
import {Spacing} from '../../theme/spacing';
import {GlassCard} from './GlassCard';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

const SHEET_HEIGHT = 500;
const SHEET_DISMISS_DISTANCE = 90;

interface ShareUser {
  id: string;
  displayName: string;
  email: string;
  photoURL: string;
}

interface ShareContentModalProps {
  visible: boolean;
  sharedContent?: SharedContentPayload;
  contentType?: 'post' | 'reel' | 'profile';
  postId?: string;
  thumbnailUrl?: string;
  mediaUrl?: string;
  caption?: string;
  authorName?: string;
  authorAvatar?: string;
  authorId?: string;
  onClose: () => void;
  onShareComplete?: (sharesCount: number) => void;
}

export const ShareContentModal: React.FC<ShareContentModalProps> = ({
  visible,
  sharedContent,
  contentType,
  postId,
  thumbnailUrl,
  mediaUrl,
  caption,
  authorName,
  authorAvatar,
  authorId,
  onClose,
  onShareComplete,
}) => {
  const insets = useSafeAreaInsets();
  const [users, setUsers] = useState<ShareUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [selectedUserIds, setSelectedUserIds] = useState<Record<string, boolean>>({});
  const [sentUserIds, setSentUserIds] = useState<Record<string, boolean>>({});
  
  const sheetY = useRef(new Animated.Value(0)).current;
  const isClosingRef = useRef(false);
  const resolvedSharedContent = sharedContent ?? {
    contentType: contentType || 'post',
    postId,
    thumbnailUrl,
    mediaUrl,
    caption,
    authorName,
    authorAvatar,
    authorId,
  };
  const isProfileShare = resolvedSharedContent.contentType === 'profile';
  const previewImageUri = isProfileShare
    ? resolvedSharedContent.profilePhoto ||
      resolvedSharedContent.authorAvatar ||
      resolvedSharedContent.thumbnailUrl ||
      ''
    : resolvedSharedContent.thumbnailUrl || '';
  const previewFallbackLabel = (
    isProfileShare
      ? resolvedSharedContent.name ||
        resolvedSharedContent.username ||
        resolvedSharedContent.authorName ||
        'P'
      : resolvedSharedContent.authorName || 'S'
  )
    .trim()
    .charAt(0)
    .toUpperCase();
  const previewTypeLabel =
    resolvedSharedContent.contentType === 'reel'
      ? '🎥 Reel'
      : isProfileShare
      ? '👤 Profile'
      : '🖼️ Post';
  const previewCaptionText = isProfileShare
    ? resolvedSharedContent.bio?.trim() ||
      (resolvedSharedContent.username
        ? `@${resolvedSharedContent.username.replace(/^@+/, '')}`
        : 'Open this profile in one tap')
    : resolvedSharedContent.caption || 'No caption';
  const previewAuthorText = isProfileShare
    ? resolvedSharedContent.name ||
      resolvedSharedContent.authorName ||
      resolvedSharedContent.username ||
      'Profile'
    : resolvedSharedContent.authorName || 'Unknown';
  const sendingLabel =
    resolvedSharedContent.contentType === 'reel'
      ? 'reel'
      : isProfileShare
      ? 'profile'
      : 'post';

  useEffect(() => {
    if (visible) {
      loadUsers();
      isClosingRef.current = false;
      sheetY.setValue(0);
      setSelectedUserIds({});
      setSentUserIds({});
    }
  }, [sheetY, visible]);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const data = await fetchChatUsers();
      setUsers(data);
    } catch (error) {
      console.error('[ShareContentModal] Error loading users:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = useCallback(() => {
    if (isClosingRef.current) return;
    isClosingRef.current = true;
    
    Animated.timing(sheetY, {
      toValue: 600, // Move past SHEET_HEIGHT + insets.bottom
      duration: 200,
      useNativeDriver: true,
    }).start(() => {
      onClose();
    });
  }, [onClose, sheetY]);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, gestureState) => gestureState.dy > 0,
      onPanResponderMove: (_, gestureState) => {
        if (gestureState.dy > 0) {
          sheetY.setValue(gestureState.dy);
        }
      },
      onPanResponderRelease: (_, gestureState) => {
        if (gestureState.dy > SHEET_DISMISS_DISTANCE) {
          handleClose();
        } else {
          Animated.spring(sheetY, {
            toValue: 0,
            useNativeDriver: true,
          }).start();
        }
      },
    })
  ).current;

  const toggleUser = (userId: string) => {
    setSelectedUserIds(prev => ({
      ...prev,
      [userId]: !prev[userId],
    }));
  };

  const handleSend = async () => {
    const recipientUserIds = Object.keys(selectedUserIds).filter(id => selectedUserIds[id]);
    if (recipientUserIds.length === 0) return;

    setSharing(true);
    const toastId = showToast(`Sending ${sendingLabel}...`, 'loading');
    
    try {
      const result = await shareContentToChats({
        recipientUserIds,
        sharedContent: resolvedSharedContent,
      });

      hideToast(toastId);
      showToast(
        `${sendingLabel.charAt(0).toUpperCase()}${sendingLabel.slice(1)} sent!`,
        'success',
      );

      // Mark as sent visually
      const newSent = {...sentUserIds};
      recipientUserIds.forEach(id => {
        newSent[id] = true;
      });
      setSentUserIds(newSent);
      
      onShareComplete?.(result.sharesCount);
      
      // Close immediately after success without toast
      handleClose();
    } catch (error) {
      hideToast(toastId);
      console.error('[ShareContentModal] Error sharing:', error);
      showToast('Sharing failed', 'error');
    } finally {
      setSharing(false);
    }
  };

  const selectedCount = Object.values(selectedUserIds).filter(Boolean).length;

  const renderUser = ({item}: {item: ShareUser}) => {
    const isSelected = !!selectedUserIds[item.id];
    const isSent = !!sentUserIds[item.id];
    const isActive = isSelected || isSent;

    return (
      <TouchableOpacity
        style={styles.userCard}
        onPress={() => toggleUser(item.id)}
        activeOpacity={0.8}
      >
        {/* Avatar: matches SuggestedCard exactly */}
        <View style={styles.avatarContainer}>
          {/* Selection ring — sits behind the avatar */}
          <View
            style={[
              styles.avatarRing,
              isActive && (isSent ? styles.avatarRingSent : styles.avatarRingSelected),
            ]}
          >
            {item.photoURL ? (
              <Image source={{uri: item.photoURL}} style={styles.avatar} />
            ) : (
              <View style={[styles.avatar, styles.avatarFallback]}>
                <Text style={styles.avatarFallbackText}>
                  {(item.displayName || 'U').charAt(0).toUpperCase()}
                </Text>
              </View>
            )}
          </View>

          {/* Instagram-style tick badge at bottom-right */}
          {isActive && (
            <View style={[styles.tickBadge, isSent && styles.tickBadgeSent]}>
              <Svg width={10} height={10} viewBox="0 0 24 24" fill="none">
                <Path
                  d="M20 6L9 17l-5-5"
                  stroke="#fff"
                  strokeWidth={3.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
            </View>
          )}
        </View>

        {/* Name — matches cardName from SuggestedUsersRow */}
        <Text style={styles.userName} numberOfLines={1}>
          {item.displayName}
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      <View style={styles.backdrop}>
        <TouchableOpacity 
          style={styles.backdropPress} 
          activeOpacity={1} 
          onPress={handleClose} 
        />
        <Animated.View
          style={[
            styles.sheet,
            {
              transform: [{translateY: sheetY}],
              height: SHEET_HEIGHT + insets.bottom,
              paddingBottom: insets.bottom > 0 ? insets.bottom : 20,
            },
          ]}
          {...panResponder.panHandlers}
        >
          <View style={styles.handle} />
          
          <Text style={styles.title}>Share to Chat</Text>

          {/* Preview Card */}
          <GlassCard style={styles.previewCard}>
            {previewImageUri ? (
              <Image source={{uri: previewImageUri}} style={styles.previewThumb} />
            ) : (
              <View style={[styles.previewThumb, styles.previewThumbFallback]}>
                <Text style={styles.previewThumbFallbackText}>{previewFallbackLabel}</Text>
              </View>
            )}
            <View style={styles.previewMeta}>
              <Text style={styles.previewType}>
                {previewTypeLabel}
              </Text>
              <Text style={styles.previewCaption} numberOfLines={2}>
                {previewCaptionText}
              </Text>
              <Text style={styles.previewAuthor}>
                {isProfileShare ? previewAuthorText : `by ${previewAuthorText}`}
              </Text>
            </View>
          </GlassCard>

          {loading ? (
            <View style={styles.loaderContainer}>
              <ActivityIndicator color={Colors.text.primary} />
            </View>
          ) : (
            <>
              <FlatList
                data={users}
                renderItem={renderUser}
                keyExtractor={item => item.id}
                numColumns={4}
                style={styles.list}
                contentContainerStyle={styles.listContent}
                columnWrapperStyle={styles.listColumnWrapper}
                showsVerticalScrollIndicator={false}
                ListEmptyComponent={
                  <Text style={styles.emptyText}>No friends found</Text>
                }
              />

              <TouchableOpacity
                style={[
                  styles.sendButton,
                  selectedCount === 0 && styles.sendButtonDisabled,
                  sharing && styles.sendButtonSharing
                ]}
                disabled={selectedCount === 0 || sharing}
                onPress={handleSend}
              >
                {sharing ? (
                  <ActivityIndicator color="#000" size="small" />
                ) : (
                  <Text style={styles.sendButtonText}>
                    {selectedCount > 0 ? `Send to ${selectedCount}` : 'Select friends'}
                  </Text>
                )}
              </TouchableOpacity>
            </>
          )}
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  backdropPress: {
    flex: 1,
  },
  sheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#16161a',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingTop: 12,
    paddingHorizontal: Spacing.md,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignSelf: 'center',
    marginBottom: 16,
  },
  title: {
    color: Colors.text.primary,
    fontSize: Fonts.size.lg,
    fontWeight: Fonts.weight.bold,
    textAlign: 'center',
    marginBottom: 16,
  },
  previewCard: {
    flexDirection: 'row',
    padding: 10,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  previewThumb: {
    width: 60,
    height: 60,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  previewThumbFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewThumbFallbackText: {
    color: Colors.text.primary,
    fontSize: Fonts.size.lg,
    fontWeight: Fonts.weight.bold,
  },
  previewMeta: {
    flex: 1,
    marginLeft: 12,
    justifyContent: 'center',
  },
  previewType: {
    color: Colors.text.muted,
    fontSize: Fonts.size.xs,
    fontWeight: Fonts.weight.bold,
    marginBottom: 2,
  },
  previewCaption: {
    color: Colors.text.primary,
    fontSize: Fonts.size.sm,
    lineHeight: 18,
  },
  previewAuthor: {
    color: Colors.text.secondary,
    fontSize: Fonts.size.xs,
    marginTop: 2,
  },
  loaderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingBottom: 10,
    paddingHorizontal: 4,
  },
  listColumnWrapper: {
    justifyContent: 'flex-start',
  },
  /* ── Avatar Card Grid (matches SuggestedCard / feed style) ─── */
  userCard: {
    width: '25%',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 2,
  },
  avatarContainer: {
    position: 'relative',
    width: 60,
    height: 60,
  },
  /* Outer ring — 2.5 px border, transparent by default */
  avatarRing: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 2.5,
    borderColor: 'transparent',
    padding: 2,
    backgroundColor: 'rgba(255,255,255,0.06)',
    overflow: 'hidden',
  },
  avatarRingSelected: {
    borderColor: Colors.accent.purple,
    backgroundColor: 'rgba(123,97,255,0.12)',
  },
  avatarRingSent: {
    borderColor: Colors.success,
    backgroundColor: 'rgba(76,217,100,0.10)',
  },
  /* Avatar image fills the ring */
  avatar: {
    width: '100%',
    height: '100%',
    borderRadius: 26,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  avatarFallback: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.accent.purple + '44',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  avatarFallbackText: {
    color: Colors.text.primary,
    fontSize: 20,
    fontWeight: Fonts.weight.bold,
  },
  /* Instagram-style small circle badge pinned bottom-right */
  tickBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: Colors.accent.purple,
    borderWidth: 2,
    borderColor: '#16161a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tickBadgeSent: {
    backgroundColor: Colors.success,
  },
  /* Name — exact match to SuggestedCard cardName */
  userName: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.text.primary,
    marginTop: 7,
    textAlign: 'center',
    maxWidth: 68,
  },
  emptyText: {
    color: Colors.text.muted,
    textAlign: 'center',
    marginTop: 40,
  },
  sendButton: {
    height: 50,
    backgroundColor: '#fff',
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
  },
  sendButtonDisabled: {
    opacity: 0.5,
  },
  sendButtonSharing: {
    backgroundColor: 'rgba(255,255,255,0.8)',
  },
  sendButtonText: {
    color: '#000',
    fontSize: Fonts.size.md,
    fontWeight: Fonts.weight.bold,
  },
});
