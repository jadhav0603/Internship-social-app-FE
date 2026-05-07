import {
  getPasswordRequirementStatuses,
  getPasswordStrength,
  normalizeEmail,
  validateEmail,
  validatePassword,
  validateRequiredPassword,
  validatePasswordConfirmation,
} from './authValidation';

describe('authValidation', () => {
  it('normalizes email addresses', () => {
    expect(normalizeEmail('  USER@Example.COM ')).toBe('user@example.com');
  });

  it('rejects empty and malformed email addresses', () => {
    expect(validateEmail('')).toBe('Email is required.');
    expect(validateEmail('invalid-email')).toBe('Enter a valid email address.');
  });

  it('rejects missing passwords for required-only checks', () => {
    expect(validateRequiredPassword('', 'New password')).toBe('New password is required.');
    expect(validateRequiredPassword('secret')).toBeNull();
  });

  it('rejects weak passwords for strong-password checks', () => {
    expect(validatePassword('', 'New password')).toBe('New password is required.');
    expect(validatePassword('12345678')).toBe(
      'Password must include: minimum 8 characters, at least 1 uppercase letter, at least 1 lowercase letter, at least 1 number, at least 1 special character.',
    );
    expect(validatePassword('Abcd1234!')).toBeNull();
  });

  it('reports password requirement status and strength', () => {
    expect(getPasswordRequirementStatuses('Abcd1234!')).toEqual([
      {key: 'length', label: 'Minimum 8 characters', met: true},
      {key: 'uppercase', label: 'At least 1 uppercase letter', met: true},
      {key: 'lowercase', label: 'At least 1 lowercase letter', met: true},
      {key: 'number', label: 'At least 1 number', met: true},
      {key: 'special', label: 'At least 1 special character', met: true},
    ]);

    expect(getPasswordStrength('')).toEqual({label: 'Too weak', score: 0, progress: 0});
    expect(getPasswordStrength('abcd1234')).toEqual({label: 'Medium', score: 3, progress: 0.6});
    expect(getPasswordStrength('Abcd1234!')).toEqual({label: 'Strong', score: 5, progress: 1});
  });

  it('checks password confirmation', () => {
    expect(validatePasswordConfirmation('secret123', 'different')).toBe('Passwords do not match.');
    expect(validatePasswordConfirmation('secret123', 'secret123')).toBeNull();
  });
});
