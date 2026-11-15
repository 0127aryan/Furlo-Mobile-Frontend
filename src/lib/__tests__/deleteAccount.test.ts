import { deleteAccount } from '@/api/auth';
import { apiFetch } from '@/api/client';
import { clearTokens } from '@/lib/secureStore';
import { useAuthStore } from '@/store/useAuthStore';

jest.mock('@/api/client', () => ({
  apiFetch: jest.fn(),
  ApiError: class ApiError extends Error {},
  refreshAccessToken: jest.fn(),
}));

jest.mock('@/lib/secureStore', () => ({
  clearTokens: jest.fn().mockResolvedValue(undefined),
  consumePendingOAuthState: jest.fn(),
  getAccessToken: jest.fn(),
  getAuthCache: jest.fn(),
  getRefreshToken: jest.fn(),
  setAuthCache: jest.fn(),
  setPendingOAuthState: jest.fn(),
  setTokens: jest.fn(),
}));

jest.mock('expo-web-browser', () => ({
  openAuthSessionAsync: jest.fn(),
  maybeCompleteAuthSession: jest.fn(),
}));

describe('deleteAccount', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useAuthStore.setState({
      user: { id: 'user-1', email: 'test@example.com' } as any,
      activePet: null,
    });
  });

  it('calls DELETE /auth/account, clears tokens, and clears auth store on success', async () => {
    (apiFetch as jest.Mock).mockResolvedValueOnce({ success: true });

    await deleteAccount();

    expect(apiFetch).toHaveBeenCalledWith('/auth/account', { method: 'DELETE' });
    expect(clearTokens).toHaveBeenCalledTimes(1);
    expect(useAuthStore.getState().user).toBeNull();
  });

  it('does not clear tokens or auth store if DELETE /auth/account fails', async () => {
    (apiFetch as jest.Mock).mockRejectedValueOnce(new Error('Network error'));

    await expect(deleteAccount()).rejects.toThrow('Network error');

    expect(clearTokens).not.toHaveBeenCalled();
    expect(useAuthStore.getState().user).not.toBeNull();
  });
});
