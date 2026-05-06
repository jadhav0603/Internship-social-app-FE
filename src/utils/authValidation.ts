const EMAIL_REGEX = /\S+@\S+\.\S+/;
const MIN_PASSWORD_LENGTH = 8;
const UPPERCASE_REGEX = /[A-Z]/;
const LOWERCASE_REGEX = /[a-z]/;
const NUMBER_REGEX = /\d/;
const SPECIAL_CHARACTER_REGEX = /[^A-Za-z0-9]/;

export const PASSWORD_REQUIREMENTS = [
  {
    key: 'length',
    label: `Minimum ${MIN_PASSWORD_LENGTH} characters`,
    test: (password: string) => password.length >= MIN_PASSWORD_LENGTH,
  },
  {
    key: 'uppercase',
    label: 'At least 1 uppercase letter',
    test: (password: string) => UPPERCASE_REGEX.test(password),
  },
  {
    key: 'lowercase',
    label: 'At least 1 lowercase letter',
    test: (password: string) => LOWERCASE_REGEX.test(password),
  },
  {
    key: 'number',
    label: 'At least 1 number',
    test: (password: string) => NUMBER_REGEX.test(password),
  },
  {
    key: 'special',
    label: 'At least 1 special character',
    test: (password: string) => SPECIAL_CHARACTER_REGEX.test(password),
  },
] as const;

export const normalizeEmail = (email: string) => email.trim().toLowerCase();

export const validateEmail = (email: string) => {
  const normalizedEmail = normalizeEmail(email);

  if (!normalizedEmail) {
    return 'Email is required.';
  }

  if (!EMAIL_REGEX.test(normalizedEmail)) {
    return 'Enter a valid email address.';
  }

  return null;
};

export const validateRequiredPassword = (password: string, label = 'Password') => {
  if (!password) {
    return `${label} is required.`;
  }

  return null;
};

export const getPasswordRequirementStatuses = (password: string) =>
  PASSWORD_REQUIREMENTS.map(requirement => ({
    key: requirement.key,
    label: requirement.label,
    met: requirement.test(password),
  }));

export const getPasswordStrength = (password: string) => {
  const metCount = getPasswordRequirementStatuses(password).filter(requirement => requirement.met)
    .length;

  if (!password) {
    return {
      label: 'Too weak',
      score: 0,
      progress: 0,
    };
  }

  if (metCount <= 2) {
    return {
      label: 'Weak',
      score: metCount,
      progress: metCount / PASSWORD_REQUIREMENTS.length,
    };
  }

  if (metCount === 3 || metCount === 4) {
    return {
      label: 'Medium',
      score: metCount,
      progress: metCount / PASSWORD_REQUIREMENTS.length,
    };
  }

  return {
    label: 'Strong',
    score: metCount,
    progress: 1,
  };
};

export const validatePassword = (password: string, label = 'Password') => {
  const requiredPasswordError = validateRequiredPassword(password, label);
  if (requiredPasswordError) {
    return requiredPasswordError;
  }

  const unmetRequirement = PASSWORD_REQUIREMENTS.find(requirement => !requirement.test(password));
  if (unmetRequirement) {
    return `${label} must include: ${PASSWORD_REQUIREMENTS.map(requirement => requirement.label.toLowerCase()).join(', ')}.`;
  }

  return null;
};

export const validatePasswordConfirmation = (
  password: string,
  confirmPassword: string,
  message = 'Passwords do not match.',
) => {
  if (password !== confirmPassword) {
    return message;
  }

  return null;
};
