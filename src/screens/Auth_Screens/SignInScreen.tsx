import React, {useState} from 'react';
import {
  ActivityIndicator,
  ImageBackground,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {colors, spacing} from '../../theme';

const BACKGROUND_IMAGE =
  'https://images.unsplash.com/photo-1559827260-dc66d52bef19?q=80&w=1600&auto=format&fit=crop';

const socialOptions = [{id: 'google', label: 'G', color: colors.google}];

type SignInScreenProps = {
  onEmailSignIn: (email: string, password: string) => Promise<void>;
  onForgotPassword: (email: string) => Promise<void>;
  onGoogleSignIn: () => Promise<void>;
  onOpenSignUp: () => void;
};

const SignInScreen = ({
  onEmailSignIn,
  onForgotPassword,
  onGoogleSignIn,
  onOpenSignUp,
}: SignInScreenProps) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [loadingAction, setLoadingAction] = useState<'email' | 'google' | 'reset' | null>(
    null,
  );

  const handleEmailSignIn = async () => {
    setLoadingAction('email');
    setMessage(null);
    try {
      await onEmailSignIn(email, password);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to sign in right now.');
    } finally {
      setLoadingAction(null);
    }
  };

  const handleResetPassword = async () => {
    setLoadingAction('reset');
    setMessage(null);
    try {
      await onForgotPassword(email);
      setMessage('Password reset email sent. Check your inbox.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to send reset email.');
    } finally {
      setLoadingAction(null);
    }
  };

  const handleGoogleSignIn = async () => {
    setLoadingAction('google');
    setMessage(null);
    try {
      await onGoogleSignIn();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Google sign-in failed.');
    } finally {
      setLoadingAction(null);
    }
  };

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

      <ImageBackground
        source={{uri: BACKGROUND_IMAGE}}
        resizeMode="cover"
        blurRadius={3}
        style={styles.background}>
        <View style={styles.overlay}>
          <SafeAreaView style={styles.safeArea}>
            <View style={styles.card}>
              <Text style={styles.title}>Sign In</Text>
              {message ? <Text style={styles.message}>{message}</Text> : null}

              <Text style={styles.label}>Email address</Text>
              <TextInput
                placeholder="your email address"
                placeholderTextColor={colors.textMuted}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                value={email}
                onChangeText={setEmail}
                style={styles.input}
              />

              <Text style={styles.label}>Password</Text>
              <TextInput
                placeholder="your password here"
                placeholderTextColor={colors.textMuted}
                secureTextEntry
                value={password}
                onChangeText={setPassword}
                style={styles.input}
              />

              <Pressable style={styles.forgotWrap} onPress={handleResetPassword}>
                <Text style={styles.forgot}>Forgot password</Text>
              </Pressable>

              <Pressable
                style={[styles.button, loadingAction ? styles.buttonDisabled : null]}
                onPress={handleEmailSignIn}
                disabled={loadingAction !== null}>
                {loadingAction === 'email' ? (
                  <ActivityIndicator color={colors.textPrimary} />
                ) : (
                  <Text style={styles.buttonText}>Sign In</Text>
                )}
              </Pressable>

              <View style={styles.dividerRow}>
                <View style={styles.divider} />
                <Text style={styles.dividerText}>Connect with</Text>
                <View style={styles.divider} />
              </View>

              <View style={styles.socialRow}>
                {socialOptions.map(option => (
                  <Pressable
                    key={option.id}
                    style={[styles.socialButton, loadingAction ? styles.buttonDisabled : null]}
                    onPress={handleGoogleSignIn}
                    disabled={loadingAction !== null}>
                    {loadingAction === 'google' ? (
                      <ActivityIndicator color={colors.textPrimary} />
                    ) : (
                      <Text style={[styles.socialLabel, {color: option.color}]}>
                        {option.label}
                      </Text>
                    )}
                  </Pressable>
                ))}
              </View>

              <Pressable onPress={onOpenSignUp} hitSlop={8}>
                <Text style={styles.footerText}>
                  Don&apos;t have any account? <Text style={styles.footerLink}>Sign Up</Text>
                </Text>
              </Pressable>
            </View>
          </SafeAreaView>
        </View>
      </ImageBackground>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  background: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(4, 8, 18, 0.52)',
  },
  safeArea: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    borderRadius: 34,
    paddingHorizontal: 22,
    paddingTop: 28,
    paddingBottom: 30,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 20},
    shadowOpacity: 0.34,
    shadowRadius: 36,
    elevation: 14,
  },
  title: {
    color: colors.textPrimary,
    fontSize: 34,
    lineHeight: 40,
    fontWeight: '700',
    marginBottom: spacing.lg,
  },
  label: {
    color: colors.textSecondary,
    fontSize: 14,
    fontWeight: '600',
    marginBottom: spacing.xs,
  },
  message: {
    color: colors.textSecondary,
    marginBottom: spacing.md,
    lineHeight: 20,
  },
  input: {
    height: 56,
    borderRadius: 16,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.md,
    color: colors.textPrimary,
    backgroundColor: colors.inputFill,
    borderWidth: 1,
    borderColor: colors.inputBorder,
  },
  forgotWrap: {
    alignSelf: 'flex-start',
    marginTop: -4,
    marginBottom: spacing.lg,
  },
  forgot: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '500',
  },
  button: {
    height: 58,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.lg,
    backgroundColor: colors.buttonFill,
    borderWidth: 1,
    borderColor: colors.buttonBorder,
    shadowColor: colors.buttonGlow,
    shadowOffset: {width: 0, height: 10},
    shadowOpacity: 0.4,
    shadowRadius: 22,
    elevation: 8,
  },
  buttonText: {
    color: colors.textPrimary,
    fontSize: 17,
    fontWeight: '700',
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  divider: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
  },
  dividerText: {
    color: colors.textMuted,
    fontSize: 13,
    marginHorizontal: spacing.sm,
  },
  socialRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 14,
    marginBottom: spacing.xl,
  },
  socialButton: {
    flex: 1,
    height: 74,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.07)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
  },
  socialLabel: {
    fontSize: 28,
    fontWeight: '700',
    textTransform: 'none',
  },
  footerText: {
    color: colors.textSecondary,
    textAlign: 'center',
    fontSize: 15,
  },
  footerLink: {
    color: colors.accent,
    fontWeight: '700',
  },
});

export default SignInScreen;
