import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  AppState,
  AppStateStatus,
  Dimensions,
  KeyboardAvoidingView,
  Modal,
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
import AuthActionButton from '../../components/auth/AuthActionButton';
import PasswordVisibilityIcon from '../../components/auth/PasswordVisibilityIcon';
import {colors, spacing} from '../../theme';
import {
  getPasswordRequirementStatuses,
  getPasswordStrength,
  validateEmail,
  validatePassword,
  validatePasswordConfirmation,
  validateRequiredPassword,
} from '../../utils/authValidation';

const {width} = Dimensions.get('window');

const socialOptions = [{id: 'google', label: 'G', color: colors.google}];

type SignUpScreenProps = {
  onEmailSignUp: (name: string, email: string, password: string) => Promise<void>;
  onEmailVerificationComplete: (email: string, password: string) => Promise<void>;
  onResendVerificationEmail: (
    email: string,
    password: string,
  ) => Promise<{alreadyVerified: boolean}>;
  onGoogleSignUp: () => Promise<void>;
  onOpenSignIn: () => void;
};

const showValidationAlert = (message: string) => {
  Alert.alert('Validation Error', message);
};

const isAlreadyRegisteredError = (message: string) =>
  message.toLowerCase().includes('already in use') ||
  message.toLowerCase().includes('already registered');

const SignUpScreen = ({
  onEmailSignUp,
  onEmailVerificationComplete,
  onResendVerificationEmail,
  onGoogleSignUp,
  onOpenSignIn,
}: SignUpScreenProps) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isPasswordFocused, setIsPasswordFocused] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isConfirmPasswordVisible, setIsConfirmPasswordVisible] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [isVerificationModalVisible, setIsVerificationModalVisible] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(60);
  const [loadingAction, setLoadingAction] = useState<
    'email' | 'google' | 'resendVerification' | 'verifyEmail' | null
  >(null);
  const verificationCheckTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const passwordStrength = getPasswordStrength(password);
  const passwordRequirements = getPasswordRequirementStatuses(password).filter(
    requirement => !requirement.met,
  );
  const normalizedEmail = email.trim().toLowerCase();

  const clearVerificationCheckTimeout = useCallback(() => {
    if (verificationCheckTimeoutRef.current) {
      clearTimeout(verificationCheckTimeoutRef.current);
      verificationCheckTimeoutRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!isVerificationModalVisible || resendCooldown <= 0) {
      return;
    }

    const intervalId = setInterval(() => {
      setResendCooldown(currentValue => {
        if (currentValue <= 1) {
          clearInterval(intervalId);
          return 0;
        }

        return currentValue - 1;
      });
    }, 1000);

    return () => {
      clearInterval(intervalId);
    };
  }, [isVerificationModalVisible, resendCooldown]);

  useEffect(() => {
    return () => {
      clearVerificationCheckTimeout();
    };
  }, [clearVerificationCheckTimeout]);

  const handleEmailSignUp = async () => {
    const emailError = validateEmail(email);
    if (emailError) {
      showValidationAlert(emailError);
      return;
    }

    const passwordError = validatePassword(password);
    if (passwordError) {
      showValidationAlert(passwordError);
      return;
    }

    const confirmPasswordError = validatePasswordConfirmation(password, confirmPassword);
    if (confirmPasswordError) {
      showValidationAlert(confirmPasswordError);
      return;
    }

    setLoadingAction('email');
    setMessage(null);
    try {
      await onEmailSignUp(name, email, password);
      setMessage('Verification email sent. We will sign you in automatically once it is confirmed.');
      setResendCooldown(60);
      setIsVerificationModalVisible(true);
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unable to create your account.';

      if (isAlreadyRegisteredError(errorMessage)) {
        showValidationAlert('This email is already registered.');
      }

      setMessage(errorMessage);
    } finally {
      setLoadingAction(null);
    }
  };

  const handleResendVerification = async () => {
    if (resendCooldown > 0) {
      return;
    }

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

    setLoadingAction('resendVerification');
    setMessage(null);
    try {
      const result = await onResendVerificationEmail(email, password);
      if (result.alreadyVerified) {
        setMessage('Email verified. Signing you in...');
        await onEmailVerificationComplete(email, password);
        clearVerificationCheckTimeout();
        setIsVerificationModalVisible(false);
      } else {
        setMessage(`A new verification link was sent to ${normalizedEmail}.`);
        setResendCooldown(60);
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to resend verification email.');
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

  const handleVerificationComplete = useCallback(async () => {
    const emailError = validateEmail(email);
    if (emailError) {
      setMessage(emailError);
      return;
    }

    const passwordError = validateRequiredPassword(password);
    if (passwordError) {
      setMessage(passwordError);
      return;
    }

    setLoadingAction('verifyEmail');
    setMessage('Checking your verification status...');
    try {
      await onEmailVerificationComplete(email, password);
      clearVerificationCheckTimeout();
      setIsVerificationModalVisible(false);
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : 'Email verification is still pending. Please try again in a moment.',
      );
    } finally {
      setLoadingAction(null);
    }
  }, [clearVerificationCheckTimeout, email, onEmailVerificationComplete, password]);

  useEffect(() => {
    if (!isVerificationModalVisible) {
      clearVerificationCheckTimeout();
      return;
    }

    if (loadingAction === 'verifyEmail') {
      return;
    }

    verificationCheckTimeoutRef.current = setTimeout(() => {
      handleVerificationComplete().catch(() => {
        // Errors are handled inside handleVerificationComplete.
      });
    }, 3000);

    return () => {
      clearVerificationCheckTimeout();
    };
  }, [
    clearVerificationCheckTimeout,
    handleVerificationComplete,
    isVerificationModalVisible,
    loadingAction,
  ]);

  useEffect(() => {
    if (!isVerificationModalVisible) {
      return;
    }

    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      if (nextAppState === 'active') {
        clearVerificationCheckTimeout();
        handleVerificationComplete().catch(() => {
          // Errors are handled inside handleVerificationComplete.
        });
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);

    return () => {
      subscription.remove();
    };
  }, [clearVerificationCheckTimeout, handleVerificationComplete, isVerificationModalVisible]);

  const closeVerificationModal = () => {
    setIsVerificationModalVisible(false);
  };

  const handleOpenSignIn = () => {
    closeVerificationModal();
    onOpenSignIn();
  };

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

      <View style={styles.background}>
        <KeyboardAvoidingView
          style={styles.keyboardView}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <SafeAreaView style={styles.safeArea}>
            <ScrollView
              contentContainerStyle={styles.scrollContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}>
              <View style={styles.card}>
                <View pointerEvents="none" style={styles.cardGlow} />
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
                  <View style={styles.passwordInputWrap}>
                    <TextInput
                      key={isPasswordVisible ? 'signup-password-visible' : 'signup-password-hidden'}
                      placeholder="your password here"
                      placeholderTextColor={colors.textMuted}
                      secureTextEntry={!isPasswordVisible}
                      value={password}
                      onChangeText={setPassword}
                      onFocus={() => setIsPasswordFocused(true)}
                      onBlur={() => setIsPasswordFocused(false)}
                      style={styles.passwordInput}
                    />
                    <Pressable
                      style={styles.passwordToggle}
                      onPress={() => setIsPasswordVisible(currentValue => !currentValue)}>
                      <PasswordVisibilityIcon visible={isPasswordVisible} />
                    </Pressable>
                  </View>

                  {isPasswordFocused ? (
                    <View style={styles.passwordHelperCard}>
                      <View style={styles.passwordStrengthHeader}>
                        <Text style={styles.passwordStrengthLabel}>Password strength</Text>
                        <Text
                          style={[
                            styles.passwordStrengthValue,
                            passwordStrength.label === 'Strong'
                              ? styles.passwordStrengthStrong
                              : passwordStrength.label === 'Medium'
                                ? styles.passwordStrengthMedium
                                : styles.passwordStrengthWeak,
                          ]}>
                          {passwordStrength.label}
                        </Text>
                      </View>
                      <View style={styles.passwordStrengthTrack}>
                        <View
                          style={[
                            styles.passwordStrengthFill,
                            {
                              width: `${Math.max(
                                passwordStrength.progress * 100,
                                password ? 12 : 0,
                              )}%`,
                            },
                            passwordStrength.label === 'Strong'
                              ? styles.passwordStrengthFillStrong
                              : passwordStrength.label === 'Medium'
                                ? styles.passwordStrengthFillMedium
                                : styles.passwordStrengthFillWeak,
                          ]}
                        />
                      </View>

                      {passwordRequirements.map(requirement => (
                        <Text
                          key={requirement.key}
                          style={[
                            styles.passwordRequirement,
                            requirement.met
                              ? styles.passwordRequirementMet
                              : styles.passwordRequirementUnmet,
                          ]}>
                          {requirement.met ? '[x]' : '[ ]'} {requirement.label}
                        </Text>
                      ))}
                    </View>
                  ) : null}

                  <Text style={styles.label}>Confirm Password</Text>
                  <View style={styles.passwordInputWrap}>
                    <TextInput
                      key={
                        isConfirmPasswordVisible
                          ? 'signup-confirm-password-visible'
                          : 'signup-confirm-password-hidden'
                      }
                      placeholder="confirm your password"
                      placeholderTextColor={colors.textMuted}
                      secureTextEntry={!isConfirmPasswordVisible}
                      value={confirmPassword}
                      onChangeText={setConfirmPassword}
                      style={styles.passwordInput}
                    />
                    <Pressable
                      style={styles.passwordToggle}
                      onPress={() => setIsConfirmPasswordVisible(currentValue => !currentValue)}>
                      <PasswordVisibilityIcon visible={isConfirmPasswordVisible} />
                    </Pressable>
                  </View>

                  <AuthActionButton
                    label="SIGN UP"
                    onPress={handleEmailSignUp}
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

                <Pressable onPress={handleOpenSignIn} hitSlop={8}>
                  <Text style={styles.footerText}>
                    Already have account? <Text style={styles.footerLink}>Sign In</Text>
                  </Text>
                </Pressable>
              </View>
            </ScrollView>
          </SafeAreaView>
        </KeyboardAvoidingView>
      </View>

      <Modal
        visible={isVerificationModalVisible}
        transparent
        animationType="fade"
        onRequestClose={closeVerificationModal}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Verify Your Email</Text>
              <Pressable onPress={closeVerificationModal} hitSlop={8}>
                <Text style={styles.modalClose}>Close</Text>
              </Pressable>
            </View>

            <Text style={styles.modalMessage}>
              Waiting for email verification for {normalizedEmail || 'your email address'}.
            </Text>
            <Text style={styles.modalHint}>
              Open your inbox and click the verification link. We will keep checking and sign you
              in automatically as soon as Firebase confirms it.
            </Text>

            {message ? <Text style={styles.message}>{message}</Text> : null}

            <View style={styles.timerCard}>
              <Text style={styles.timerLabel}>Resend available in</Text>
              <Text style={styles.timerValue}>
                00:{String(resendCooldown).padStart(2, '0')}
              </Text>
            </View>

            <Pressable
              style={[
                styles.secondaryButton,
                (loadingAction !== null || resendCooldown > 0) ? styles.buttonDisabled : null,
              ]}
              onPress={handleResendVerification}
              disabled={loadingAction !== null || resendCooldown > 0}>
              {loadingAction === 'resendVerification' ? (
                <ActivityIndicator color={colors.textPrimary} />
              ) : (
                <Text style={styles.secondaryButtonText}>
                  {resendCooldown > 0 ? 'Wait to Resend Link' : 'Resend Verification Link'}
                </Text>
              )}
            </Pressable>

            {loadingAction === 'verifyEmail' ? (
              <View style={styles.verificationStatusRow}>
                <ActivityIndicator color={colors.textPrimary} />
                <Text style={styles.verificationStatusText}>Checking verification...</Text>
              </View>
            ) : null}

            <Pressable style={styles.modalSecondaryLink} onPress={handleOpenSignIn}>
              <Text style={styles.modalSecondaryLinkText}>Back to Sign In</Text>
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
    backgroundColor: 'rgba(7, 10, 18, 0.82)',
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
    backgroundColor: '#101626',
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
  modalMessage: {
    color: colors.textPrimary,
    fontSize: 15,
    lineHeight: 22,
    marginBottom: spacing.sm,
  },
  modalHint: {
    color: colors.textSecondary,
    fontSize: 14,
    lineHeight: 21,
    marginBottom: spacing.md,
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
    marginBottom: 12,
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
  passwordHelperCard: {
    borderRadius: 16,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginTop: -4,
    marginBottom: spacing.md,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  passwordStrengthHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  passwordStrengthLabel: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  passwordStrengthValue: {
    fontSize: 13,
    fontWeight: '700',
  },
  passwordStrengthWeak: {
    color: '#ff7b7b',
  },
  passwordStrengthMedium: {
    color: '#ffd166',
  },
  passwordStrengthStrong: {
    color: '#7ae582',
  },
  passwordStrengthTrack: {
    height: 8,
    borderRadius: 999,
    overflow: 'hidden',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    marginBottom: spacing.sm,
  },
  passwordStrengthFill: {
    height: '100%',
    borderRadius: 999,
  },
  passwordStrengthFillWeak: {
    backgroundColor: '#ff7b7b',
  },
  passwordStrengthFillMedium: {
    backgroundColor: '#ffd166',
  },
  passwordStrengthFillStrong: {
    backgroundColor: '#7ae582',
  },
  passwordRequirement: {
    fontSize: 12,
    lineHeight: 18,
  },
  passwordRequirementMet: {
    color: '#b9fbc0',
  },
  passwordRequirementUnmet: {
    color: colors.textMuted,
  },
  secondaryButton: {
    height: 52,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.lg,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
  },
  secondaryButtonText: {
    color: colors.textSecondary,
    fontSize: 15,
    fontWeight: '700',
  },
  modalSecondaryLink: {
    marginTop: spacing.md,
    alignItems: 'center',
  },
  modalSecondaryLinkText: {
    color: colors.textSecondary,
    fontSize: 14,
    fontWeight: '600',
  },
  verificationStatusRow: {
    marginTop: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  verificationStatusText: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '600',
    marginLeft: spacing.xs,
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
  timerCard: {
    borderRadius: 18,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    marginBottom: spacing.md,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  timerLabel: {
    color: colors.textMuted,
    fontSize: 12,
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  timerValue: {
    color: colors.textPrimary,
    fontSize: 24,
    fontWeight: '700',
  },
});

export default SignUpScreen;
