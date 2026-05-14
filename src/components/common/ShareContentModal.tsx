import React, { useCallback, useEffect, useRef, useState } from 'react';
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
import auth from '@react-native-firebase/auth';
import {
  fetchChatUsers,
  shareContentToChats,
  type SharedContentPayload,
} from '../../services/chatmessaging/chatApi';
import { reelsApi } from '../../api/reelsApi';
import { getCachedProfile } from '../../services/profile';
import { showToast, hideToast } from './ThemedToast';
import { Colors } from '../../theme/colors';
import { Fonts } from '../../theme/fonts';
import { Spacing } from '../../theme/spacing';
import { GlassCard } from './GlassCard';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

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
      const senderId = getCachedProfile()?.id || auth().currentUser?.uid || '';
      const result: any = contentType === 'reel'
        ? await reelsApi.shareReel(postId, {
          senderId,
          receiverIds: recipientUserIds,
        })
        : await shareContentToChats({
          postId,
          contentType,
          recipientUserIds,
        });

      hideToast(toastId);
      showToast(
        `${sendingLabel.charAt(0).toUpperCase()}${sendingLabel.slice(1)} sent!`,
        'success',
      );

      // Mark as sent visually
      const newSent = { ...sentUserIds };
      recipientUserIds.forEach(id => {
        newSent[id] = true;
      });
      setSentUserIds(newSent);

      const sharesCount =
        typeof result?.data?.sharesCount === 'number'
          ? result.data.sharesCount
          : typeof result?.sharesCount === 'number'
            ? result.sharesCount
            : recipientUserIds.length;

      onShareComplete?.(sharesCount);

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

  const renderUser = ({ item }: { item: ShareUser }) => {
    const isSelected = !!selectedUserIds[item.id];
    const isSent = !!sentUserIds[item.id];

    return (
      <TouchableOpacity
        style={[styles.userRow, isSelected && styles.selectedUserRow]}
        onPress={() => toggleUser(item.id)}
        activeOpacity={0.7}
      >
        <Image source={{ uri: item.photoURL }} style={styles.avatar} />
        <View style={styles.userInfo}>
          <Text style={styles.userName}>{item.displayName}</Text>
          <Text style={styles.userEmail}>{item.email}</Text>
        </View>
        <View style={[
          styles.checkbox,
          isSelected && styles.checkboxSelected,
          isSent && styles.checkboxSent
        ]}>
          {isSent ? (
            <Text style={styles.checkMark}>✓</Text>
          ) : isSelected ? (
            <View style={styles.checkDot} />
          ) : null}
        </View>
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
              transform: [{ translateY: sheetY }],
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
              <Image source={{ uri: previewImageUri }} style={styles.previewThumb} />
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
                style={styles.list}
                contentContainerStyle={styles.listContent}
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
    backgroundColor: 'transparent',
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
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderRadius: 12,
  },
  selectedUserRow: {
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  userInfo: {
    flex: 1,
    marginLeft: 12,
  },
  userName: {
    color: Colors.text.primary,
    fontSize: Fonts.size.md,
    fontWeight: Fonts.weight.semibold,
  },
  userEmail: {
    color: Colors.text.secondary,
    fontSize: Fonts.size.xs,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxSelected: {
    borderColor: Colors.text.primary,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  checkboxSent: {
    borderColor: '#4BB543',
    backgroundColor: '#4BB543',
  },
  checkDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.text.primary,
  },
  checkMark: {
    color: '#000',
    fontSize: 14,
    fontWeight: 'bold',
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
