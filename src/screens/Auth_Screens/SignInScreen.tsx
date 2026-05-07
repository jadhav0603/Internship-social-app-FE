import React, {useEffect, useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  ImageBackground,
  Modal,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {SignupOtpState} from '../../services/backendAuth';
import {colors, spacing} from '../../theme';
import {
  getPasswordRequirementStatuses,
  getPasswordStrength,
  validateEmail,
  validatePassword,
  validateRequiredPassword,
  validatePasswordConfirmation,
} from '../../utils/authValidation';

const BACKGROUND_IMAGE =
  'https://images.unsplash.com/photo-1559827260-dc66d52bef19?q=80&w=1600&auto=format&fit=crop';

const socialOptions = [{id: 'google', label: 'G', color: colors.google}];

type SignInScreenProps = {
  onEmailSignIn: (email: string, password: string) => Promise<void>;
  onForgotPasswordStart: (email: string) => Promise<SignupOtpState>;
  onForgotPasswordVerify: (email: string, otp: string, newPassword: string) => Promise<void>;
  onForgotPasswordResendOtp: (email: string) => Promise<SignupOtpState>;
  onGoogleSignIn: () => Promise<void>;
  onOpenSignUp: () => void;
};

const formatCountdown = (totalSeconds: number) => {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
};

const showValidationAlert = (message: string) => {
  Alert.alert('Validation Error', message);
};

const SignInScreen = ({
  onEmailSignIn,
  onForgotPasswordStart,
  onForgotPasswordVerify,
  onForgotPasswordResendOtp,
  onGoogleSignIn,
  onOpenSignUp,
}: SignInScreenProps) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [resetOtp, setResetOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [isNewPasswordVisible, setIsNewPasswordVisible] = useState(false);
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [isConfirmNewPasswordVisible, setIsConfirmNewPasswordVisible] = useState(false);
  const [isResetModalVisible, setIsResetModalVisible] = useState(false);
  const [resetStepActive, setResetStepActive] = useState(false);
  const [resendCountdown, setResendCountdown] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const [resetMessage, setResetMessage] = useState<string | null>(null);
  const [loadingAction, setLoadingAction] = useState<
    'email' | 'google' | 'reset' | 'resetVerify' | 'resetResend' | null
  >(null);
  const newPasswordStrength = getPasswordStrength(newPassword);
  const newPasswordRequirements = getPasswordRequirementStatuses(newPassword).filter(
    requirement => !requirement.met,
  );

  useEffect(() => {
    if (resendCountdown <= 0) {
      return undefined;
    }

    const timer = setInterval(() => {
      setResendCountdown(currentValue => (currentValue > 0 ? currentValue - 1 : 0));
    }, 1000);

    return () => clearInterval(timer);
  }, [resendCountdown]);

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

  const handleResetPassword = async () => {
    if (!isResetModalVisible) {
      setIsResetModalVisible(true);
      setResetMessage(null);
      return;
    }

    const emailError = validateEmail(email);
    if (emailError) {
      showValidationAlert(emailError);
      return;
    }

    setLoadingAction('reset');
    setResetMessage(null);
    try {
      const resetState = await onForgotPasswordStart(email);
      setResetStepActive(true);
      setResetOtp('');
      setNewPassword('');
      setConfirmNewPassword('');
      setResendCountdown(resetState.resendAvailableInSeconds);
      setResetMessage(`We sent a 6-digit reset OTP to ${resetState.email}.`);
    } catch (error) {
      setResetMessage(error instanceof Error ? error.message : 'Unable to send reset email.');
    } finally {
      setLoadingAction(null);
    }
  };

  const handleVerifyResetPassword = async () => {
    const passwordError = validatePassword(newPassword, 'New password');
    if (passwordError) {
      showValidationAlert(passwordError);
      return;
    }

    const confirmPasswordError = validatePasswordConfirmation(
      newPassword,
      confirmNewPassword,
      'New passwords do not match.',
    );
    if (confirmPasswordError) {
      showValidationAlert(confirmPasswordError);
      return;
    }

    const emailError = validateEmail(email);
    if (emailError) {
      showValidationAlert(emailError);
      return;
    }

    setLoadingAction('resetVerify');
    setResetMessage(null);
    try {
      await onForgotPasswordVerify(email, resetOtp, newPassword);
      setIsResetModalVisible(false);
      setResetStepActive(false);
      setResetOtp('');
      setNewPassword('');
      setConfirmNewPassword('');
      setResendCountdown(0);
      setMessage('Password updated successfully. You can sign in now.');
    } catch (error) {
      setResetMessage(error instanceof Error ? error.message : 'Unable to reset password.');
    } finally {
      setLoadingAction(null);
    }
  };

  const handleResendResetOtp = async () => {
    const emailError = validateEmail(email);
    if (emailError) {
      showValidationAlert(emailError);
      return;
    }

    setLoadingAction('resetResend');
    setResetMessage(null);
    try {
      const resetState = await onForgotPasswordResendOtp(email);
      setResendCountdown(resetState.resendAvailableInSeconds);
      setResetMessage(`A new reset OTP was sent to ${resetState.email}.`);
    } catch (error) {
      setResetMessage(error instanceof Error ? error.message : 'Unable to resend reset OTP.');
    } finally {
      setLoadingAction(null);
    }
  };

  const closeResetModal = () => {
    setIsResetModalVisible(false);
    setLoadingAction(currentValue =>
      currentValue === 'reset' || currentValue === 'resetVerify' || currentValue === 'resetResend'
        ? null
        : currentValue,
    );
  };

  const resetForgotPasswordState = (shouldCloseModal = false) => {
    if (shouldCloseModal) {
      closeResetModal();
    }

    setResetStepActive(false);
    setResetOtp('');
    setNewPassword('');
    setConfirmNewPassword('');
    setResendCountdown(0);
    setResetMessage(null);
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
              <View style={styles.passwordInputWrap}>
                <TextInput
                  placeholder="your password here"
                  placeholderTextColor={colors.textMuted}
                  secureTextEntry={!isPasswordVisible}
                  value={password}
                  onChangeText={setPassword}
                  style={styles.passwordInput}
                />
                <Pressable onPress={() => setIsPasswordVisible(currentValue => !currentValue)}>
                  <Text style={styles.passwordToggle}>
                    {isPasswordVisible ? 'Hide' : 'Show'}
                  </Text>
                </Pressable>
              </View>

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

              <>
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
              </>

              <Pressable onPress={onOpenSignUp} hitSlop={8}>
                <Text style={styles.footerText}>
                  Don&apos;t have any account? <Text style={styles.footerLink}>Sign Up</Text>
                </Text>
              </Pressable>
            </View>
          </SafeAreaView>
        </View>
      </ImageBackground>

      <Modal
        visible={isResetModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => resetForgotPasswordState(true)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Reset Password</Text>
              <Pressable onPress={() => resetForgotPasswordState(true)} hitSlop={8}>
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
              editable={!resetStepActive}
              style={styles.input}
            />

            {resetStepActive ? (
              <>
                <Text style={styles.label}>Reset OTP</Text>
                <TextInput
                  placeholder="enter the 6-digit code"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="number-pad"
                  autoCapitalize="none"
                  autoCorrect={false}
                  value={resetOtp}
                  onChangeText={setResetOtp}
                  maxLength={6}
                  style={styles.input}
                />

                <Text style={styles.label}>New Password</Text>
                <View style={styles.passwordInputWrap}>
                  <TextInput
                    placeholder="create your new password"
                    placeholderTextColor={colors.textMuted}
                    secureTextEntry={!isNewPasswordVisible}
                    value={newPassword}
                    onChangeText={setNewPassword}
                    style={styles.passwordInput}
                  />
                  <Pressable
                    onPress={() => setIsNewPasswordVisible(currentValue => !currentValue)}>
                    <Text style={styles.passwordToggle}>
                      {isNewPasswordVisible ? 'Hide' : 'Show'}
                    </Text>
                  </Pressable>
                </View>

                <View style={styles.passwordHelperCard}>
                  <View style={styles.passwordStrengthHeader}>
                    <Text style={styles.passwordStrengthLabel}>Password strength</Text>
                    <Text
                      style={[
                        styles.passwordStrengthValue,
                        newPasswordStrength.label === 'Strong'
                          ? styles.passwordStrengthStrong
                          : newPasswordStrength.label === 'Medium'
                          ? styles.passwordStrengthMedium
                          : styles.passwordStrengthWeak,
                      ]}>
                      {newPasswordStrength.label}
                    </Text>
                  </View>
                  <View style={styles.passwordStrengthTrack}>
                    <View
                      style={[
                        styles.passwordStrengthFill,
                        {
                          width: `${Math.max(
                            newPasswordStrength.progress * 100,
                            newPassword ? 12 : 0,
                          )}%`,
                        },
                        newPasswordStrength.label === 'Strong'
                          ? styles.passwordStrengthFillStrong
                          : newPasswordStrength.label === 'Medium'
                          ? styles.passwordStrengthFillMedium
                          : styles.passwordStrengthFillWeak,
                      ]}
                    />
                  </View>

                  {newPasswordRequirements.map(requirement => (
                    <Text
                      key={requirement.key}
                      style={[
                        styles.passwordRequirement,
                        requirement.met
                          ? styles.passwordRequirementMet
                          : styles.passwordRequirementUnmet,
                      ]}>
                      {requirement.met ? '✓' : '•'} {requirement.label}
                    </Text>
                  ))}
                </View>

                <Text style={styles.label}>Confirm New Password</Text>
                <View style={styles.passwordInputWrap}>
                  <TextInput
                    placeholder="confirm your new password"
                    placeholderTextColor={colors.textMuted}
                    secureTextEntry={!isConfirmNewPasswordVisible}
                    value={confirmNewPassword}
                    onChangeText={setConfirmNewPassword}
                    style={styles.passwordInput}
                  />
                  <Pressable
                    onPress={() =>
                      setIsConfirmNewPasswordVisible(currentValue => !currentValue)
                    }>
                    <Text style={styles.passwordToggle}>
                      {isConfirmNewPasswordVisible ? 'Hide' : 'Show'}
                    </Text>
                  </Pressable>
                </View>

                <View style={styles.resetInfoRow}>
                  <Text style={styles.resetInfoText}>
                    Resend available in {formatCountdown(resendCountdown)}
                  </Text>
                  <Pressable onPress={() => resetForgotPasswordState()} hitSlop={8}>
                    <Text style={styles.resetActionText}>Start over</Text>
                  </Pressable>
                </View>

                <Pressable
                  style={[styles.button, loadingAction ? styles.buttonDisabled : null]}
                  onPress={handleVerifyResetPassword}
                  disabled={loadingAction !== null}>
                  {loadingAction === 'resetVerify' ? (
                    <ActivityIndicator color={colors.textPrimary} />
                  ) : (
                    <Text style={styles.buttonText}>Update Password</Text>
                  )}
                </Pressable>

                <Pressable
                  style={[
                    styles.secondaryButton,
                    loadingAction || resendCountdown > 0 ? styles.buttonDisabled : null,
                  ]}
                  onPress={handleResendResetOtp}
                  disabled={loadingAction !== null || resendCountdown > 0}>
                  {loadingAction === 'resetResend' ? (
                    <ActivityIndicator color={colors.textPrimary} />
                  ) : (
                    <Text style={styles.secondaryButtonText}>Resend OTP</Text>
                  )}
                </Pressable>
              </>
            ) : (
              <Pressable
                style={[styles.button, loadingAction ? styles.buttonDisabled : null]}
                onPress={handleResetPassword}
                disabled={loadingAction !== null}>
                {loadingAction === 'reset' ? (
                  <ActivityIndicator color={colors.textPrimary} />
                ) : (
                  <Text style={styles.buttonText}>Send OTP</Text>
                )}
              </Pressable>
            )}
          </View>
        </View>
      </Modal>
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
  passwordInputWrap: {
    height: 56,
    borderRadius: 16,
    paddingLeft: spacing.md,
    paddingRight: spacing.sm,
    marginBottom: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.inputFill,
    borderWidth: 1,
    borderColor: colors.inputBorder,
  },
  passwordInput: {
    flex: 1,
    height: '100%',
    color: colors.textPrimary,
  },
  passwordToggle: {
    color: colors.accent,
    fontSize: 14,
    fontWeight: '700',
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
  resetInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: -4,
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  resetInfoText: {
    flex: 1,
    color: colors.textMuted,
    fontSize: 13,
  },
  resetActionText: {
    color: colors.accent,
    fontSize: 13,
    fontWeight: '700',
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

