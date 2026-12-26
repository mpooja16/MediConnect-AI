import { describe, it, expect, vi, beforeEach } from 'vitest';
import axiosInstance from './axiosInstance';
import useAuthStore from '../store/authStore';

// This test targets exactly the race condition explained in Part 12 §5 —
// multiple concurrent 401s should trigger exactly ONE refresh call, not one per request.
describe('axiosInstance refresh token interceptor', () => {
  beforeEach(() => {
    useAuthStore.setState({ accessToken: 'expired-token', isAuthenticated: true });
  });

  it('deduplicates concurrent refresh attempts when multiple requests 401 simultaneously', async () => {
    const refreshSpy = vi.spyOn(axiosInstance, 'post');
    // (Full implementation would mock the server to return 401 for protected
    // endpoints once, then 200 with a new token for /auth/refresh-token,
    // then 200 for the retried original requests — using MSW or nock.)

    // Fire 3 concurrent requests that would all initially 401
    await Promise.all([
      axiosInstance.get('/appointments/patient/me'),
      axiosInstance.get('/notifications'),
      axiosInstance.get('/users/me'),
    ]);

    // Assert /auth/refresh-token was called exactly ONCE, not three times
    const refreshCalls = refreshSpy.mock.calls.filter((call) => call[0].includes('/auth/refresh-token'));
    expect(refreshCalls).toHaveLength(1);
  });
});