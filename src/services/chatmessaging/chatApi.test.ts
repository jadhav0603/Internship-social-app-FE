import {shareContentToChats} from './chatApi';
import {fetchApiWithFallback} from '../../api/apiClient';

jest.mock('../../api/apiClient', () => ({
  fetchApiWithFallback: jest.fn(),
  markNonRetryable: <TError extends Error>(error: TError) => error,
  API_UPLOAD_TIMEOUT_MS: 30000,
}));

const mockedFetchApiWithFallback = fetchApiWithFallback as jest.MockedFunction<
  typeof fetchApiWithFallback
>;

const mockedGetIdToken = jest.fn().mockResolvedValue('token-123');

jest.mock('@react-native-firebase/auth', () => {
  const authModule = jest.fn(() => ({
    currentUser: {
      getIdToken: mockedGetIdToken,
    },
  }));

  return {
    __esModule: true,
    default: authModule,
  };
});

const createResponse = (body: unknown, ok = true) =>
  ({
    ok,
    json: jest.fn().mockResolvedValue(body),
  }) as unknown as Response;

describe('shareContentToChats', () => {
  beforeEach(() => {
    mockedFetchApiWithFallback.mockReset();
    mockedGetIdToken.mockClear();
  });

  it('does not require postId for profile shares', async () => {
    mockedFetchApiWithFallback.mockResolvedValue(
      createResponse({
        success: true,
        data: {
          results: [],
          sharesCount: 0,
        },
      }),
    );

    await shareContentToChats({
      recipientUserIds: ['user-1'],
      sharedContent: {
        contentType: 'profile',
        userId: '507f1f77bcf86cd799439011',
        name: 'Vijay',
      },
    });

    expect(mockedFetchApiWithFallback).toHaveBeenCalledWith(
      '/chat/share-content',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          recipientUserIds: ['user-1'],
          contentType: 'profile',
          postId: undefined,
          sharedContent: {
            contentType: 'profile',
            userId: '507f1f77bcf86cd799439011',
            name: 'Vijay',
          },
        }),
      }),
    );
  });
});
