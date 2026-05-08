import React, {useEffect, useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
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
import LinearGradient from 'react-native-linear-gradient';
import {SafeAreaView} from 'react-native-safe-area-context';
import AuthActionButton from '../../components/auth/AuthActionButton';
import PasswordVisibilityIcon from '../../components/auth/PasswordVisibilityIcon';
import {SignupOtpState} from '../../services/backendAuth';
import {colors, spacing} from '../../theme';
import {
  getPasswordRequirementStatuses,
  getPasswordStrength,
  validateEmail,
  validatePassword,
  validatePasswordConfirmation,
} from '../../utils/authValidation';

const {width} = Dimensions.get('window');
const BACKGROUND_IMAGE = require('../../assets/images/auth/signup.png');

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
  const [isPasswordFocused, setIsPasswordFocused] = useState(false);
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
        source={BACKGROUND_IMAGE}
        resizeMode="cover"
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
                      key={isPasswordVisible ? 'signup-password-visible' : 'signup-password-hidden'}
                      placeholder="your password here"
                      placeholderTextColor={colors.textMuted}
                      secureTextEntry={!isPasswordVisible}
                      value={password}
                      onChangeText={setPassword}
                      onFocus={() => setIsPasswordFocused(true)}
                      onBlur={() => setIsPasswordFocused(false)}
                      editable={!otpStepActive}
                      style={styles.passwordInput}
                    />
                    <Pressable
                      style={styles.passwordToggle}
                      onPress={() => setIsPasswordVisible(currentValue => !currentValue)}>
                      <PasswordVisibilityIcon visible={isPasswordVisible} />
                    </Pressable>
                  </View>

                  {isPasswordFocused ? <View style={styles.passwordHelperCard}>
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
                  </View> : null}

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
                      editable={!otpStepActive}
                      style={styles.passwordInput}
                    />
                    <Pressable
                      style={styles.passwordToggle}
                      onPress={() => setIsConfirmPasswordVisible(currentValue => !currentValue)}>
                      <PasswordVisibilityIcon visible={isConfirmPasswordVisible} />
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
                        <LinearGradient
                          colors={['#ff67ba', '#b34bff']}
                          start={{x: 0, y: 0.5}}
                          end={{x: 1, y: 0.5}}
                          style={styles.buttonGradient}>
                          {loadingAction === 'verify' ? (
                            <ActivityIndicator color={colors.textPrimary} />
                          ) : (
                            <Text style={styles.buttonText}>VERIFY OTP</Text>
                          )}
                        </LinearGradient>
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
                    <AuthActionButton
                      label="SIGN UP"
                      onPress={handleEmailSignUp}
                      loading={loadingAction === 'email'}
                      disabled={loadingAction !== null}
                    />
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
    backgroundColor: '#140f1d',
  },
  background: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(18, 10, 28, 0.34)',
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
  button: {
    width: '100%',
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: spacing.xs,
    marginBottom: 18,
    shadowColor: '#d86cff',
    shadowOffset: {width: 0, height: 0},
    shadowOpacity: 1,
    shadowRadius: 22,
    elevation: 18,
    overflow: 'hidden',
  },
  buttonGradient: {
    width: '100%',
    height: '100%',
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 4,
    textShadowColor: 'rgba(255,255,255,0.8)',
    textShadowOffset: {width: 0, height: 0},
    textShadowRadius: 12,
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
    color: 'rgba(255,255,255,0.72)',
    fontSize: 12,
  },
  otpActionText: {
    color: '#d25aff',
    fontSize: 12,
    fontWeight: '700',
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
});

export default SignUpScreen;

