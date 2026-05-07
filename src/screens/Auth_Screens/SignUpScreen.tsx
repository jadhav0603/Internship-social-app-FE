import React, {useEffect, useState} from 'react';
import {
  ActivityIndicator,
  Alert,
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
import {SignupOtpState} from '../../services/backendAuth';
import {colors, spacing} from '../../theme';
import {
  getPasswordRequirementStatuses,
  getPasswordStrength,
  validateEmail,
  validatePassword,
  validatePasswordConfirmation,
} from '../../utils/authValidation';

const BACKGROUND_IMAGE =
  'https://images.unsplash.com/photo-1519608487953-e999c86e7455?q=80&w=1600&auto=format&fit=crop';

const socialOptions = [{id: 'google', label: 'G', color: colors.google}];

type SignUpScreenProps = {
  onEmailSignUp: (name: string, email: string, password: string) => Promise<SignupOtpState>;
  onVerifyOtp: (email: string, password: string, otp: string) => Promise<void>;
  onResendOtp: (email: string) => Promise<SignupOtpState>;
  onGoogleSignUp: () => Promise<void>;
  onOpenSignIn: () => void;
};

const formatCountdown = (totalSeconds: number) => {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
};

const showValidationAlert = (message: string) => {
  Alert.alert('Validation Error', message);
};

const isAlreadyRegisteredError = (message: string) =>
  message.toLowerCase().includes('already in use') ||
  message.toLowerCase().includes('already registered');

const SignUpScreen = ({
  onEmailSignUp,
  onVerifyOtp,
  onResendOtp,
  onGoogleSignUp,
  onOpenSignIn,
}: SignUpScreenProps) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isConfirmPasswordVisible, setIsConfirmPasswordVisible] = useState(false);
  const [otp, setOtp] = useState('');
  const [otpStepActive, setOtpStepActive] = useState(false);
  const [resendCountdown, setResendCountdown] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const [loadingAction, setLoadingAction] = useState<'email' | 'google' | 'verify' | 'resend' | null>(null);
  const passwordStrength = getPasswordStrength(password);
  const passwordRequirements = getPasswordRequirementStatuses(password).filter(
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
      const signupState = await onEmailSignUp(name, email, password);
      setOtpStepActive(true);
      setOtp('');
      setResendCountdown(signupState.resendAvailableInSeconds);
      setMessage(`We sent a 6-digit OTP to ${signupState.email}.`);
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

  const handleVerifyOtp = async () => {
    setLoadingAction('verify');
    setMessage(null);
    try {
      await onVerifyOtp(email, password, otp);
      setMessage('OTP verified successfully. Signing you in...');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to verify OTP.');
    } finally {
      setLoadingAction(null);
    }
  };

  const handleResendOtp = async () => {
    const emailError = validateEmail(email);
    if (emailError) {
      showValidationAlert(emailError);
      return;
    }

    setLoadingAction('resend');
    setMessage(null);
    try {
      const signupState = await onResendOtp(email);
      setResendCountdown(signupState.resendAvailableInSeconds);
      setMessage(`A new OTP was sent to ${signupState.email}.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to resend OTP.');
    } finally {
      setLoadingAction(null);
    }
  };

  const resetOtpStep = () => {
    setOtpStepActive(false);
    setOtp('');
    setResendCountdown(0);
    setMessage(null);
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
                    editable={!otpStepActive}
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
                    editable={!otpStepActive}
                    style={styles.input}
                  />

                  <Text style={styles.label}>Create Password</Text>
                  <View style={styles.passwordInputWrap}>
                    <TextInput
                      placeholder="your password here"
                      placeholderTextColor={colors.textMuted}
                      secureTextEntry={!isPasswordVisible}
                      value={password}
                      onChangeText={setPassword}
                      editable={!otpStepActive}
                      style={styles.passwordInput}
                    />
                    <Pressable onPress={() => setIsPasswordVisible(currentValue => !currentValue)}>
                      <Text style={styles.passwordToggle}>
                        {isPasswordVisible ? 'Hide' : 'Show'}
                      </Text>
                    </Pressable>
                  </View>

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
                          {width: `${Math.max(passwordStrength.progress * 100, password ? 12 : 0)}%`},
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
                        {requirement.met ? '✓' : '•'} {requirement.label}
                      </Text>
                    ))}
                  </View>

                  <Text style={styles.label}>Confirm Password</Text>
                  <View style={styles.passwordInputWrap}>
                    <TextInput
                      placeholder="confirm your password"
                      placeholderTextColor={colors.textMuted}
                      secureTextEntry={!isConfirmPasswordVisible}
                      value={confirmPassword}
                      onChangeText={setConfirmPassword}
                      editable={!otpStepActive}
                      style={styles.passwordInput}
                    />
                    <Pressable
                      onPress={() => setIsConfirmPasswordVisible(currentValue => !currentValue)}>
                      <Text style={styles.passwordToggle}>
                        {isConfirmPasswordVisible ? 'Hide' : 'Show'}
                      </Text>
                    </Pressable>
                  </View>

                  {otpStepActive ? (
                    <>
                      <Text style={styles.label}>Email OTP</Text>
                      <TextInput
                        placeholder="enter the 6-digit code"
                        placeholderTextColor={colors.textMuted}
                        keyboardType="number-pad"
                        autoCapitalize="none"
                        autoCorrect={false}
                        value={otp}
                        onChangeText={setOtp}
                        maxLength={6}
                        style={styles.input}
                      />

                      <View style={styles.otpInfoRow}>
                        <Text style={styles.otpInfoText}>
                          Resend available in {formatCountdown(resendCountdown)}
                        </Text>
                        <Pressable onPress={resetOtpStep} hitSlop={8}>
                          <Text style={styles.otpActionText}>Change details</Text>
                        </Pressable>
                      </View>

                      <Pressable
                        style={[styles.button, loadingAction ? styles.buttonDisabled : null]}
                        onPress={handleVerifyOtp}
                        disabled={loadingAction !== null}>
                        {loadingAction === 'verify' ? (
                          <ActivityIndicator color={colors.textPrimary} />
                        ) : (
                          <Text style={styles.buttonText}>Verify OTP</Text>
                        )}
                      </Pressable>

                      <Pressable
                        style={[
                          styles.secondaryButton,
                          loadingAction || resendCountdown > 0 ? styles.buttonDisabled : null,
                        ]}
                        onPress={handleResendOtp}
                        disabled={loadingAction !== null || resendCountdown > 0}>
                        {loadingAction === 'resend' ? (
                          <ActivityIndicator color={colors.textPrimary} />
                        ) : (
                          <Text style={styles.secondaryButtonText}>Resend OTP</Text>
                        )}
                      </Pressable>
                    </>
                  ) : (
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
                  )}

                  {!otpStepActive ? (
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
                    </>
                  ) : null}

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
  passwordInputWrap: {
    height: 56,
    borderRadius: 16,
    paddingLeft: spacing.md,
    paddingRight: spacing.sm,
    marginBottom: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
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
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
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
  },
  buttonText: {
    color: colors.textPrimary,
    fontSize: 17,
    fontWeight: '700',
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
  buttonDisabled: {
    opacity: 0.7,
  },
  otpInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: -4,
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  otpInfoText: {
    flex: 1,
    color: colors.textMuted,
    fontSize: 13,
  },
  otpActionText: {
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

