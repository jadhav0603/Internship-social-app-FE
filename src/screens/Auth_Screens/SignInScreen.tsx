import React, {useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  Modal,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import AuthActionButton from '../../components/auth/AuthActionButton';
import PasswordVisibilityIcon from '../../components/auth/PasswordVisibilityIcon';
import {colors, spacing} from '../../theme';
import {validateEmail, validateRequiredPassword} from '../../utils/authValidation';

const {width} = Dimensions.get('window');

const socialOptions = [{id: 'google', label: 'G', color: colors.google}];

type SignInScreenProps = {
  onEmailSignIn: (email: string, password: string) => Promise<void>;
  onForgotPassword: (email: string) => Promise<void>;
  onGoogleSignIn: () => Promise<void>;
  onOpenSignUp: () => void;
};

const showValidationAlert = (message: string) => {
  Alert.alert('Validation Error', message);
};

const SignInScreen = ({
  onEmailSignIn,
  onForgotPassword,
  onGoogleSignIn,
  onOpenSignUp,
}: SignInScreenProps) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isResetModalVisible, setIsResetModalVisible] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [resetMessage, setResetMessage] = useState<string | null>(null);
  const [loadingAction, setLoadingAction] = useState<
    'email' | 'google' | 'reset' | 'resendVerification' | null
  >(null);

  const handleEmailSignIn = async () => {
    const emailError = validateEmail(email);
    if (emailError) {
      showValidationAlert(emailError);
      return;
    }

    const passwordError = validateRequiredPassword(password);
    if (passwordError) {
      showValidationAlert(passwordError);
      return;
    }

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

  const openResetModal = () => {
    setIsResetModalVisible(true);
    setResetMessage(null);
  };

  const handleResetPassword = async () => {
    const emailError = validateEmail(email);
    if (emailError) {
      showValidationAlert(emailError);
      return;
    }

    setLoadingAction('reset');
    setResetMessage(null);
    try {
      await onForgotPassword(email);
      setResetMessage(`We sent a password reset link to ${email.trim().toLowerCase()}.`);
    } catch (error) {
      setResetMessage(error instanceof Error ? error.message : 'Unable to send reset email.');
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

  const closeResetModal = () => {
    setIsResetModalVisible(false);
    setResetMessage(null);
  };

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

      <View style={styles.background}>
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.card}>
            <View pointerEvents="none" style={styles.cardGlow} />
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
            <View style={styles.passwordInputWrap}>
              <TextInput
                key={isPasswordVisible ? 'signin-password-visible' : 'signin-password-hidden'}
                placeholder="your password here"
                placeholderTextColor={colors.textMuted}
                secureTextEntry={!isPasswordVisible}
                value={password}
                onChangeText={setPassword}
                style={styles.passwordInput}
              />
              <Pressable
                style={styles.passwordToggle}
                onPress={() => setIsPasswordVisible(currentValue => !currentValue)}>
                <PasswordVisibilityIcon visible={isPasswordVisible} />
              </Pressable>
            </View>

            <Pressable style={styles.forgotWrap} onPress={openResetModal}>
              <Text style={styles.forgot}>Forgot password</Text>
            </Pressable>

            <AuthActionButton
              label="SIGN IN"
              onPress={handleEmailSignIn}
              loading={loadingAction === 'email'}
              disabled={loadingAction !== null}
            />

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

      <Modal
        visible={isResetModalVisible}
        transparent
        animationType="fade"
        onRequestClose={closeResetModal}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Reset Password</Text>
              <Pressable onPress={closeResetModal} hitSlop={8}>
                <Text style={styles.modalClose}>Close</Text>
              </Pressable>
            </View>

            {resetMessage ? <Text style={styles.message}>{resetMessage}</Text> : null}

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

            <Pressable
              style={[styles.button, loadingAction ? styles.buttonDisabled : null]}
              onPress={handleResetPassword}
              disabled={loadingAction !== null}>
              {loadingAction === 'reset' ? (
                <ActivityIndicator color={colors.textPrimary} />
              ) : (
                <Text style={styles.buttonText}>Send Reset Link</Text>
              )}
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#000000',
  },
  background: {
    flex: 1,
    backgroundColor: '#000000',
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    backgroundColor: 'rgba(2, 6, 14, 0.86)',
  },
  safeArea: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.lg,
  },
  card: {
    width: Math.min(width * 0.82, 308),
    borderRadius: 26,
    paddingHorizontal: 18,
    paddingTop: 24,
    paddingBottom: 22,
    backgroundColor: 'rgba(255,255,255,0.09)',
    borderWidth: 1.4,
    borderColor: 'rgba(245, 206, 255, 0.58)',
    overflow: 'hidden',
    shadowColor: '#f2b6ff',
    shadowOffset: {width: 0, height: 0},
    shadowOpacity: 0.9,
    shadowRadius: 24,
    elevation: 0,
    position: 'relative',
  },
  cardGlow: {
    ...StyleSheet.absoluteFill,
    borderRadius: 26,
    borderWidth: 0,
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    borderRadius: 28,
    paddingHorizontal: 22,
    paddingTop: 22,
    paddingBottom: 24,
    backgroundColor: '#0f1726',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 20},
    shadowOpacity: 0.48,
    shadowRadius: 32,
    elevation: 16,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
    gap: spacing.md,
  },
  modalTitle: {
    flex: 1,
    color: colors.textPrimary,
    fontSize: 26,
    fontWeight: '700',
  },
  modalClose: {
    color: colors.accent,
    fontSize: 14,
    fontWeight: '700',
  },
  title: {
    color: '#f8ddff',
    textAlign: 'center',
    fontSize: 37,
    lineHeight: 42,
    fontWeight: '300',
    letterSpacing: 1.5,
    marginBottom: 24,
    textShadowColor: 'rgba(255, 215, 255, 0.95)',
    textShadowOffset: {width: 0, height: 0},
    textShadowRadius: 14,
  },
  label: {
    color: 'rgba(255,255,255,0.74)',
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 6,
  },
  message: {
    color: '#f6ddff',
    marginBottom: spacing.md,
    lineHeight: 18,
    textAlign: 'center',
    fontSize: 12,
  },
  input: {
    height: 40,
    borderRadius: 8,
    paddingHorizontal: 14,
    marginBottom: 12,
    color: '#ffffff',
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    fontSize: 13,
  },
  passwordInputWrap: {
    height: 40,
    borderRadius: 8,
    paddingLeft: 14,
    paddingRight: 8,
    marginBottom: 4,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  passwordInput: {
    flex: 1,
    height: '100%',
    color: '#ffffff',
    fontSize: 13,
  },
  passwordToggle: {
    width: 36,
    height: 28,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  forgotWrap: {
    alignSelf: 'flex-end',
    marginTop: 6,
    marginBottom: 8,
  },
  forgot: {
    color: 'rgba(255,255,255,0.72)',
    fontSize: 12,
    fontWeight: '400',
  },
  button: {
    width: '100%',
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 18,
    backgroundColor: 'rgba(191, 103, 255, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 1,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  divider: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
  dividerText: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 12,
    marginHorizontal: spacing.sm,
  },
  socialRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 14,
    marginBottom: 20,
  },
  socialButton: {
    flex: 1,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.34)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
    shadowColor: '#fff',
    shadowOpacity: 0.28,
    shadowRadius: 14,
    shadowOffset: {width: 0, height: 0},
  },
  socialLabel: {
    fontSize: 20,
    fontWeight: '700',
    textTransform: 'none',
  },
  footerText: {
    color: 'rgba(255,255,255,0.82)',
    textAlign: 'center',
    fontSize: 13,
  },
  footerLink: {
    color: '#d25aff',
    fontWeight: '700',
  },
});

export default SignInScreen;
