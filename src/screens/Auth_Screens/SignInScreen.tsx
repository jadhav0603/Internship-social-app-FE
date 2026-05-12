import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  Image,
  Modal,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { DotLottie, Mode } from '@lottiefiles/dotlottie-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AuthActionButton from '../../components/auth/AuthActionButton';
import PasswordVisibilityIcon from '../../components/auth/PasswordVisibilityIcon';
import { colors, spacing } from '../../theme';
import {
  validateEmail,
  validateRequiredPassword,
} from '../../utils/authValidation';
import { showAlert } from '../../components/common/ThemedAlert';

const { width } = Dimensions.get('window');

const googleLogo = require('../../assets/images/auth/g logo.png');
const appLogo = require('../../assets/images/auth/app logo.png');
const signInHoverAnimation = require('../../assets/images/sign in hover.lottie');
const resetPasswordAnimation = require('../../assets/animations/resetpaassword.lottie');

type SignInScreenProps = {
  onEmailSignIn: (email: string, password: string) => Promise<void>;
  onForgotPassword: (email: string) => Promise<void>;
  onGoogleSignIn: () => Promise<void>;
  onOpenSignUp: () => void;
};

const showValidationAlert = (message: string) => {
  showAlert('Validation Error', message);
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
  const [shouldRenderResetAnimation, setShouldRenderResetAnimation] =
    useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [resetMessage, setResetMessage] = useState<string | null>(null);
  const [loadingAction, setLoadingAction] = useState<
    'email' | 'google' | 'reset' | 'resendVerification' | null
  >(null);

  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout> | null = null;

    if (isResetModalVisible) {
      timeoutId = setTimeout(() => {
        setShouldRenderResetAnimation(true);
      }, 16);
    } else {
      setShouldRenderResetAnimation(false);
    }

    return () => {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
    };
  }, [isResetModalVisible]);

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
      setMessage(
        error instanceof Error ? error.message : 'Unable to sign in right now.',
      );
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
      setResetMessage(
        `We sent a password reset link to ${email.trim().toLowerCase()}.`,
      );
    } catch (error) {
      setResetMessage(
        error instanceof Error ? error.message : 'Unable to send reset email.',
      );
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
      setMessage(
        error instanceof Error ? error.message : 'Google sign-in failed.',
      );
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
      <StatusBar
        barStyle="light-content"
        backgroundColor="transparent"
        translucent
      />

      <View style={styles.background}>
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.authContent}>
            <Image
              source={appLogo}
              style={styles.appLogo}
              resizeMode="contain"
            />
            <View style={styles.card}>
              <View pointerEvents="none" style={styles.cardGlow} />
              <View style={styles.titleRow}>
                <Text style={styles.title}>Sign In</Text>
                <DotLottie
                  source={signInHoverAnimation}
                  autoplay
                  loop
                  style={styles.titleAnimation}
                />
              </View>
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
                  key={
                    isPasswordVisible
                      ? 'signin-password-visible'
                      : 'signin-password-hidden'
                  }
                  placeholder="your password here"
                  placeholderTextColor={colors.textMuted}
                  secureTextEntry={!isPasswordVisible}
                  value={password}
                  onChangeText={setPassword}
                  style={styles.passwordInput}
                />
                <Pressable
                  style={styles.passwordToggle}
                  onPress={() =>
                    setIsPasswordVisible(currentValue => !currentValue)
                  }
                >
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
                <Pressable
                  style={[
                    styles.socialButton,
                    loadingAction ? styles.buttonDisabled : null,
                  ]}
                  onPress={handleGoogleSignIn}
                  disabled={loadingAction !== null}
                >
                  {loadingAction === 'google' ? (
                    <ActivityIndicator color={colors.textPrimary} />
                  ) : (
                    <Image
                      source={googleLogo}
                      style={styles.socialLogo}
                      resizeMode="contain"
                    />
                  )}
                </Pressable>
              </View>

              <Pressable onPress={onOpenSignUp} hitSlop={8}>
                <Text style={styles.footerText}>
                  Don&apos;t have any account?{' '}
                  <Text style={styles.footerLink}>Sign Up</Text>
                </Text>
              </Pressable>
            </View>
          </View>
        </SafeAreaView>
      </View>

      <Modal
        visible={isResetModalVisible}
        transparent
        animationType="fade"
        onRequestClose={closeResetModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Reset Password</Text>
              <Pressable onPress={closeResetModal} hitSlop={8}>
                <Text style={styles.modalClose}>Close</Text>
              </Pressable>
            </View>
            {shouldRenderResetAnimation ? (
              <DotLottie
                source={resetPasswordAnimation}
                autoplay
                loop
                playMode={Mode.FORWARD}
                segment={[6, 204]}
                speed={0.95}
                useFrameInterpolation
                style={styles.resetAnimation}
              />
            ) : (
              <View style={styles.resetAnimationPlaceholder} />
            )}

            {resetMessage ? (
              <Text style={styles.message}>{resetMessage}</Text>
            ) : null}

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
              style={[
                styles.button,
                loadingAction ? styles.buttonDisabled : null,
              ]}
              onPress={handleResetPassword}
              disabled={loadingAction !== null}
            >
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
  authContent: {
    width: Math.min(width * 0.82, 308),
    alignItems: 'center',
    marginTop: -96,
  },
  card: {
    width: '100%',
    borderRadius: 26,
    paddingHorizontal: 18,
    paddingTop: 24,
    paddingBottom: 22,
    backgroundColor: 'transparent',
    borderWidth: 0,
    borderColor: 'transparent',
    overflow: 'hidden',
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
    position: 'relative',
  },
  cardGlow: {
    ...StyleSheet.absoluteFill,
    borderRadius: 26,
    borderWidth: 0,
    backgroundColor: 'transparent',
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
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.48,
    shadowRadius: 32,
    elevation: 16,
  },
  resetAnimation: {
    width: 160,
    height: 160,
    alignSelf: 'center',
    marginTop: -10,
    marginBottom: 6,
  },
  resetAnimationPlaceholder: {
    width: 160,
    height: 160,
    alignSelf: 'center',
    marginTop: -10,
    marginBottom: 6,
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
    textAlign: 'left',
    fontSize: 26,
    lineHeight: 32,
    fontWeight: '400',
    letterSpacing: 0.6,
    textShadowColor: 'rgba(255, 215, 255, 0.95)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 14,
  },
  titleRow: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 20,
  },
  titleAnimation: {
    width: 54,
    height: 54,
    marginTop: -4,
  },
  appLogo: {
    width: 400,
    height: 400,
    marginBottom: -122,
  },
  label: {
    color: '#d8a7ff',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginBottom: 7,
    textTransform: 'uppercase',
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
    borderRadius: 14,
    paddingHorizontal: 14,
    marginBottom: 12,
    color: '#ffffff',
    backgroundColor: 'rgba(255,255,255,0.09)',
    borderWidth: 1,
    borderColor: 'rgba(216, 167, 255, 0.2)',
    fontSize: 13,
  },
  passwordInputWrap: {
    height: 40,
    borderRadius: 14,
    paddingLeft: 14,
    paddingRight: 8,
    marginBottom: 4,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.09)',
    borderWidth: 1,
    borderColor: 'rgba(216, 167, 255, 0.2)',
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
    borderRadius: 10,
    backgroundColor: 'rgba(216, 167, 255, 0.14)',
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
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  socialButton: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.34)',
    borderWidth: 1.6,
    borderColor: 'rgba(224, 171, 255, 0.8)',
    shadowColor: '#d88fff',
    shadowOpacity: 0.4,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 0 },
  },
  socialLogo: {
    width: 30,
    height: 30,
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
