import auth from '@react-native-firebase/auth';
import {signUpWithEmail} from './firebaseAuth';

describe('firebaseAuth', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('normalizes the email before creating an account', async () => {
    await signUpWithEmail('  USER@Example.COM ', 'secret123');

    expect(auth().createUserWithEmailAndPassword).toHaveBeenCalledWith(
      'user@example.com',
      'secret123',
    );
  });

  it('maps disabled email/password provider errors to a clear message', async () => {
    jest
      .mocked(auth().createUserWithEmailAndPassword)
      .mockRejectedValueOnce({code: 'auth/operation-not-allowed'});

    await expect(signUpWithEmail('user@example.com', 'secret123')).rejects.toThrow(
      'Email/password sign-up is disabled in Firebase. Enable the Email/Password provider in Firebase Console.',
    );
  });
});
