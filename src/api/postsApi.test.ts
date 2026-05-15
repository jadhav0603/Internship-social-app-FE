import {postsApi} from './postsApi';
import {fetchApiWithFallback} from './apiClient';

jest.mock('./apiClient', () => ({
  fetchApiWithFallback: jest.fn(),
  markNonRetryable: <TError extends Error>(error: TError) => error,
}));

const mockedFetchApiWithFallback = fetchApiWithFallback as jest.MockedFunction<
  typeof fetchApiWithFallback
>;

const createResponse = (body: unknown, ok = true) =>
  ({
    ok,
    text: jest.fn().mockResolvedValue(JSON.stringify(body)),
  }) as unknown as Response;

describe('postsApi.getSharedPost', () => {
  beforeEach(() => {
    mockedFetchApiWithFallback.mockReset();
  });

  it('loads shared posts through the fallback api client', async () => {
    mockedFetchApiWithFallback.mockResolvedValue(
      createResponse({
        success: true,
        data: {
          id: '507f1f77bcf86cd799439011',
          caption: 'Shared post',
        },
      }),
    );

    const post = await postsApi.getSharedPost(
      'token-123',
      ' 507f1f77bcf86cd799439011 ',
    );

    expect(mockedFetchApiWithFallback).toHaveBeenCalledWith(
      '/posts/shared/507f1f77bcf86cd799439011',
      {
        method: 'GET',
        headers: {
          Authorization: 'Bearer token-123',
          'Content-Type': 'application/json',
        },
      },
    );
    expect(post.id).toBe('507f1f77bcf86cd799439011');
  });

  it('throws the backend message when the shared post cannot be opened', async () => {
    mockedFetchApiWithFallback.mockResolvedValue(
      createResponse(
        {
          success: false,
          message: 'This shared post could not be found.',
        },
        false,
      ),
    );

    await expect(
      postsApi.getSharedPost('token-123', '507f1f77bcf86cd799439011'),
    ).rejects.toThrow('This shared post could not be found.');
  });
});
