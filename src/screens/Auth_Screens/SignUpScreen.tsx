import React, {useState} from 'react';
import {
  ActivityIndicator,
  ImageBackground,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {colors, spacing} from '../../theme';

const BACKGROUND_IMAGE =
  'https://images.unsplash.com/photo-1519608487953-e999c86e7455?q=80&w=1600&auto=format&fit=crop';

const socialOptions = [{id: 'google', label: 'G', color: colors.google}];

type SignUpScreenProps = {
  onEmailSignUp: (name: string, email: string, password: string) => Promise<void>;
  onGoogleSignUp: () => Promise<void>;
  onOpenSignIn: () => void;
};

const SignUpScreen = ({onEmailSignUp, onGoogleSignUp, onOpenSignIn}: SignUpScreenProps) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [loadingAction, setLoadingAction] = useState<'email' | 'google' | null>(null);

  const handleEmailSignUp = async () => {
    if (password !== confirmPassword) {
      setMessage('Passwords do not match.');
      return;
    }

    setLoadingAction('email');
    setMessage(null);
    try {
      await onEmailSignUp(name, email, password);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to create your account.');
    } finally {
      setLoadingAction(null);
    }
  };

  const handleGoogleSignUp = async () => {
    setLoadingAction('google');
    setMessage(null);
    try {
      await onGoogleSignUp();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Google sign-up failed.');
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
          <KeyboardAvoidingView
            style={styles.keyboardView}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <SafeAreaView style={styles.safeArea}>
              <ScrollView
                contentContainerStyle={styles.scrollContent}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}>
                <View style={styles.card}>
                  <Text style={styles.title}>Sign Up</Text>
                  {message ? <Text style={styles.message}>{message}</Text> : null}

                  <Text style={styles.label}>Name</Text>
                  <TextInput
                    placeholder="your full name"
                    placeholderTextColor={colors.textMuted}
                    autoCapitalize="words"
                    autoCorrect={false}
                    value={name}
                    onChangeText={setName}
                    style={styles.input}
                  />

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

                  <Text style={styles.label}>Create Password</Text>
                  <TextInput
                    placeholder="your password here"
                    placeholderTextColor={colors.textMuted}
                    secureTextEntry
                    value={password}
                    onChangeText={setPassword}
                    style={styles.input}
                  />

                  <Text style={styles.label}>Confirm Password</Text>
                  <TextInput
                    placeholder="confirm your password"
                    placeholderTextColor={colors.textMuted}
                    secureTextEntry
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    style={styles.input}
                  />

                  <Pressable
                    style={[styles.button, loadingAction ? styles.buttonDisabled : null]}
                    onPress={handleEmailSignUp}
                    disabled={loadingAction !== null}>
                    {loadingAction === 'email' ? (
                      <ActivityIndicator color={colors.textPrimary} />
                    ) : (
                      <Text style={styles.buttonText}>Sign Up</Text>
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
                        onPress={handleGoogleSignUp}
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

                  <Pressable onPress={onOpenSignIn} hitSlop={8}>
                    <Text style={styles.footerText}>
                      Already have account? <Text style={styles.footerLink}>Sign In</Text>
                    </Text>
                  </Pressable>
                </View>
              </ScrollView>
            </SafeAreaView>
          </KeyboardAvoidingView>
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
    backgroundColor: 'rgba(6, 9, 20, 0.5)',
  },
  keyboardView: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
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
    backgroundColor: 'rgba(17, 20, 37, 0.74)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 20},
    shadowOpacity: 0.36,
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
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
  },
  button: {
    height: 58,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
    backgroundColor: 'rgba(206, 220, 255, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
    shadowColor: colors.buttonGlow,
    shadowOffset: {width: 0, height: 10},
    shadowOpacity: 0.35,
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
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
  },
  socialLabel: {
    fontSize: 28,
    fontWeight: '700',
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

export default SignUpScreen;
