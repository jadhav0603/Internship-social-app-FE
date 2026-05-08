import React, {useState} from 'react';
import {
  ActivityIndicator,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {FirebaseAuthTypes} from '@react-native-firebase/auth';
import {type BackendUser} from '../../services/backendAuth';
import {colors, spacing} from '../../theme';

type AuthHomeScreenProps = {
  backendUser?: BackendUser | null;
  onOpenProfile: () => void;
  onOpenChat: () => void;
  onSignOut: () => Promise<void>;
  onDismissSuccessMessage: () => void;
  successMessage?: string | null;
  user: FirebaseAuthTypes.User;
};

const AuthHomeScreen = ({
  backendUser,
  onOpenChat,
  onOpenProfile,
  onSignOut,
  onDismissSuccessMessage,
  successMessage,
  user,
}: AuthHomeScreenProps) => {
  const [loading, setLoading] = useState(false);
  const primaryProvider = user.providerData.find(provider => provider?.providerId)?.providerId;
  const firstName =
    backendUser?.displayName?.split(' ').filter(Boolean)[0] ||
    user.displayName?.split(' ').filter(Boolean)[0] ||
    backendUser?.email?.split('@')[0] ||
    user.email?.split('@')[0] ||
    'Friend';

  const handleSignOut = async () => {
    setLoading(true);
    try {
      await onSignOut();
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        <View style={styles.heroCard}>
          <Text style={styles.eyebrow}>Sample Home</Text>
          <Text style={styles.title}>Welcome back, {firstName}</Text>
          <Text style={styles.subtitle}>
            Your login worked. This is a sample screen that opens after successful authentication.
          </Text>

          {successMessage ? (
            <View style={styles.successBanner}>
              <Text style={styles.successText}>{successMessage}</Text>
              <Pressable onPress={onDismissSuccessMessage} hitSlop={8}>
                <Text style={styles.successAction}>Dismiss</Text>
              </Pressable>
            </View>
          ) : null}

          <View style={styles.profilePill}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{firstName.charAt(0).toUpperCase()}</Text>
            </View>
            <View style={styles.profileTextWrap}>
              <Text style={styles.profileName}>{user.displayName || 'Authenticated User'}</Text>
              <Text style={styles.profileEmail}>
                {backendUser?.email || user.email || 'No email available'}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Provider</Text>
            <Text style={styles.statValue}>{primaryProvider || 'Unknown'}</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Status</Text>
            <Text style={styles.statValue}>Active</Text>
          </View>
        </View>

        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>What You Can Build Next</Text>
          <Text style={styles.sectionItem}>Open the new profile screen from here and wire more actions.</Text>
          <Text style={styles.sectionItem}>Connect this screen to your real feed or dashboard.</Text>
          <Text style={styles.sectionItem}>Load user profile data from your backend and MongoDB.</Text>
          <Text style={styles.sectionItem}>Protect app routes with backend-verified Firebase tokens.</Text>
        </View>

        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Quick Access</Text>
          <Text style={styles.sectionItem}>
            Open the themed chat tab to browse recent conversations and message users.
          </Text>

          <Pressable style={styles.secondaryButton} onPress={onOpenChat}>
            <Text style={styles.secondaryButtonText}>Chat</Text>
          </Pressable>
        </View>

        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Account Summary</Text>
          <Text style={styles.meta}>Email: {backendUser?.email || user.email || 'Not available'}</Text>
          <Text style={styles.meta}>UID: {user.uid}</Text>
          <Text style={styles.meta}>
            Mongo user ID: {backendUser?.id || 'Not synced yet'}
          </Text>
          <Text style={styles.meta}>Email verified: {user.emailVerified ? 'Yes' : 'No'}</Text>
        </View>

        <Pressable
          style={[styles.button, loading ? styles.buttonDisabled : null]}
          onPress={handleSignOut}
          disabled={loading}>
          {loading ? (
            <ActivityIndicator color={colors.textPrimary} />
          ) : (
            <Text style={styles.buttonText}>Sign Out</Text>
          )}
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  heroCard: {
    borderRadius: 28,
    padding: spacing.lg,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 18},
    shadowOpacity: 0.22,
    shadowRadius: 28,
    elevation: 10,
  },
  eyebrow: {
    color: colors.accentStrong,
    fontSize: 13,
    fontWeight: '700',
    marginBottom: spacing.sm,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  title: {
    color: colors.textPrimary,
    fontSize: 30,
    fontWeight: '700',
    marginBottom: spacing.sm,
  },
  subtitle: {
    color: colors.textSecondary,
    fontSize: 16,
    lineHeight: 24,
    marginBottom: spacing.lg,
  },
  successBanner: {
    marginBottom: spacing.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 18,
    backgroundColor: 'rgba(72, 187, 120, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(72, 187, 120, 0.35)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  successText: {
    flex: 1,
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20,
  },
  successAction: {
    color: colors.accentStrong,
    fontSize: 13,
    fontWeight: '700',
  },
  profilePill: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(111, 169, 255, 0.18)',
    marginRight: spacing.md,
  },
  avatarText: {
    color: colors.textPrimary,
    fontSize: 22,
    fontWeight: '700',
  },
  profileTextWrap: {
    flex: 1,
  },
  profileName: {
    color: colors.textPrimary,
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 2,
  },
  profileEmail: {
    color: colors.textMuted,
    fontSize: 14,
  },
  statsRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  statCard: {
    flex: 1,
    borderRadius: 22,
    padding: spacing.md,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  statLabel: {
    color: colors.textMuted,
    fontSize: 13,
    marginBottom: spacing.xs,
  },
  statValue: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  sectionCard: {
    borderRadius: 24,
    padding: spacing.lg,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  sectionTitle: {
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
    marginBottom: spacing.md,
  },
  sectionItem: {
    color: colors.textSecondary,
    fontSize: 15,
    lineHeight: 22,
    marginBottom: spacing.sm,
  },
  meta: {
    color: colors.textMuted,
    marginBottom: spacing.sm,
    lineHeight: 21,
  },
  secondaryButton: {
    height: 50,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.sm,
    backgroundColor: 'rgba(111, 169, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(111, 169, 255, 0.28)',
  },
  secondaryButtonText: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  button: {
    height: 54,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.buttonFill,
    borderWidth: 1,
    borderColor: colors.buttonBorder,
    marginTop: spacing.sm,
  },
  secondaryButton: {
    height: 54,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.07)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
  },
  secondaryButtonText: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  buttonText: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  buttonDisabled: {
    opacity: 0.7,
  },
});

export default AuthHomeScreen;
