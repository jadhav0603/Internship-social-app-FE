import React, {useCallback, useEffect, useRef, useState} from 'react';
import messaging from '@react-native-firebase/messaging';
import {Animated, Pressable, StyleSheet, Text, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {
  navigateFromNotificationPayload,
  navigateToMessenger,
} from '../../navigation/RootNavigator';
import {subscribeToChatSocketEvent} from '../../services/chatmessaging/chatSocketManager';
import {CHAT_SOCKET_EVENTS} from '../../services/chatmessaging/socketEvents';
import {useChatStore} from '../../store/chatStore';
import {colors, Colors, spacing} from '../../theme';

type ChatToastState = {
  id: number;
  title: string;
  body: string;
  conversationId?: string;
  participantUserId?: string;
  participantDisplayName?: string;
};

const getStringValue = (value: string | object | undefined) =>
  typeof value === 'string' ? value : undefined;

export const ChatMessageToast = () => {
  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState<ChatToastState | null>(null);
  const translateY = useRef(new Animated.Value(-64)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastToastSignatureRef = useRef('');
  const lastToastAtRef = useRef(0);

  const hideToast = useCallback(() => {
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: -64,
        duration: 180,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 0,
        duration: 160,
        useNativeDriver: true,
      }),
    ]).start(({finished}) => {
      if (finished) {
        setToast(null);
      }
    });
  }, [opacity, translateY]);

  const showToast = useCallback(
    ({
      body,
      conversationId,
      participantDisplayName,
      participantUserId,
      title,
    }: {
      title: string;
      body: string;
      conversationId?: string;
      participantUserId?: string;
      participantDisplayName?: string;
    }) => {
      if (!title && !body) {
        return;
      }

      const signature = `${conversationId || ''}:${participantUserId || ''}:${title}:${body}`;
      const now = Date.now();

      if (
        signature &&
        signature === lastToastSignatureRef.current &&
        now - lastToastAtRef.current < 2500
      ) {
        return;
      }

      lastToastSignatureRef.current = signature;
      lastToastAtRef.current = now;

      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }

      setToast({
        id: now,
        title: title || 'New message',
        body: body || 'You received a new message.',
        conversationId,
        participantUserId,
        participantDisplayName,
      });

      translateY.setValue(-64);
      opacity.setValue(0);

      Animated.parallel([
        Animated.timing(translateY, {
          toValue: 0,
          duration: 220,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();

      timeoutRef.current = setTimeout(() => {
        hideToast();
      }, 4000);
    },
    [hideToast, opacity, translateY],
  );

  const handleToastPress = useCallback(() => {
    if (!toast) {
      return;
    }

    hideToast();
    navigateToMessenger({
      conversationId: toast.conversationId,
      participantUserId: toast.participantUserId,
      participantDisplayName: toast.participantDisplayName,
    });
  }, [hideToast, toast]);

  useEffect(() => {
    const unsubscribe = messaging().onMessage(async remoteMessage => {
      const messageType = remoteMessage.data?.type;
      const title = remoteMessage.notification?.title || '';
      const body = remoteMessage.notification?.body || '';
      const {activeConversationId, mutedByConversation} = useChatStore.getState();
      const targetConversationId =
        getStringValue(remoteMessage.data?.conversationId) || '';

      if (
        messageType !== 'chat_message' ||
        (!title && !body) ||
        (targetConversationId && mutedByConversation[targetConversationId]) ||
        (activeConversationId && activeConversationId === targetConversationId)
      ) {
        return;
      }

      showToast({
        title,
        body,
        conversationId: getStringValue(remoteMessage.data?.conversationId),
        participantUserId: getStringValue(remoteMessage.data?.senderId),
        participantDisplayName:
          getStringValue(remoteMessage.data?.senderDisplayName) ||
          getStringValue(remoteMessage.data?.senderEmail) ||
          title ||
          undefined,
      });
    });

    return unsubscribe;
  }, [showToast]);

  useEffect(() => {
    const unsubscribeOpen = messaging().onNotificationOpenedApp(remoteMessage => {
      navigateFromNotificationPayload(remoteMessage.data || null);
    });

    messaging()
      .getInitialNotification()
      .then(remoteMessage => {
        if (remoteMessage?.data) {
          navigateFromNotificationPayload(remoteMessage.data);
        }
      })
      .catch(() => {});

    return unsubscribeOpen;
  }, []);

  useEffect(() => {
    const unsubscribeRealtime = subscribeToChatSocketEvent(
      CHAT_SOCKET_EVENTS.messageNew,
      payload => {
        const {activeConversationId, mutedByConversation} = useChatStore.getState();

        if (
          payload.conversation.isMutedMessages ||
          mutedByConversation[payload.conversationId] ||
          activeConversationId &&
          activeConversationId === payload.conversationId
        ) {
          return;
        }

        showToast({
          title:
            payload.conversation.otherParticipant.displayName ||
            payload.conversation.otherParticipant.email ||
            'New message',
          body:
            payload.message.text ||
            payload.conversation.lastMessage?.textPreview ||
            'You received a new message.',
          conversationId: payload.conversationId,
          participantUserId: payload.conversation.otherParticipant.id,
          participantDisplayName:
            payload.conversation.otherParticipant.displayName ||
            payload.conversation.otherParticipant.email ||
            undefined,
        });
      },
    );

    return unsubscribeRealtime;
  }, [showToast]);

  useEffect(
    () => () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    },
    [],
  );

  if (!toast) {
    return null;
  }

  return (
    <Animated.View
      style={[
        styles.wrap,
        {
          paddingTop: Math.max(insets.top, 12),
          opacity,
          transform: [{translateY}],
        },
      ]}>
      <Pressable onPress={handleToastPress} style={styles.card}>
        <View style={styles.eyebrowRow}>
          <View style={styles.eyebrowDot} />
          <Text numberOfLines={1} style={styles.eyebrowText}>
            Messages
          </Text>
        </View>
        <Text numberOfLines={1} style={styles.title}>
          {toast.title}
        </Text>
        <Text numberOfLines={2} style={styles.body}>
          {toast.body}
        </Text>
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1000,
    paddingHorizontal: 16,
  },
  card: {
    borderRadius: 22,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    backgroundColor: '#171B26',
    borderWidth: 1,
    borderColor: 'rgba(123, 97, 255, 0.38)',
    shadowColor: Colors.black,
    shadowOpacity: 0.42,
    shadowRadius: 20,
    shadowOffset: {width: 0, height: 12},
    elevation: 14,
  },
  eyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  eyebrowDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.accentStrong,
  },
  eyebrowText: {
    color: colors.accentStrong,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  title: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  body: {
    marginTop: 6,
    color: 'rgba(255,255,255,0.78)',
    fontSize: 13,
    lineHeight: 19,
  },
});
