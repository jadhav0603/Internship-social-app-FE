import auth from '@react-native-firebase/auth';
import {signUpWithEmail} from './firebaseAuth';

const VALID_PASSWORD = 'Secret123!';

describe('firebaseAuth', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('normalizes the email before creating an account', async () => {
    await signUpWithEmail('  USER@Example.COM ', VALID_PASSWORD, '  Test User  ');

    expect(auth().createUserWithEmailAndPassword).toHaveBeenCalledWith(
      'user@example.com',
      VALID_PASSWORD,
    );
    expect(auth().currentUser?.updateProfile).toHaveBeenCalledWith({
      displayName: 'Test User',
    });
    expect(auth().currentUser?.sendEmailVerification).toHaveBeenCalled();
    expect(auth().signOut).toHaveBeenCalled();
  });

  it('maps disabled email/password provider errors to a clear message', async () => {
    jest
      .mocked(auth().createUserWithEmailAndPassword)
      .mockRejectedValueOnce({code: 'auth/operation-not-allowed'});

    await expect(
      signUpWithEmail('user@example.com', VALID_PASSWORD, 'Test User'),
    ).rejects.toThrow(
      'Email/password sign-up is disabled in Firebase. Enable the Email/Password provider in Firebase Console.',
    );
  });

  it('requires a name for email sign-up', async () => {
    await expect(
      signUpWithEmail('user@example.com', VALID_PASSWORD, '   '),
    ).rejects.toThrow('Name is required.');
  });
});
