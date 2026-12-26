jest.mock('../../src/modules/auth/auth.repository');
jest.mock('../../src/modules/notifications/email.service');

const authRepository = require('../../src/modules/auth/auth.repository');
const emailService = require('../../src/modules/notifications/email.service');
const authService = require('../../src/modules/auth/auth.service');

describe('authService.login', () => {
  const mockComparePassword = jest.fn();

  const buildMockUser = (overrides = {}) => ({
    _id: 'user123',
    email: 'patient@test.com',
    role: 'patient',
    isActive: true,
    isLocked: false,
    loginAttempts: 0,
    comparePassword: mockComparePassword,
    toSafeObject: () => ({ _id: 'user123', email: 'patient@test.com', role: 'patient' }),
    ...overrides,
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('throws INVALID_CREDENTIALS when no user exists for the given email — WITHOUT revealing that distinction', async () => {
    authRepository.findByEmail.mockResolvedValue(null);

    await expect(authService.login('nobody@test.com', 'anypassword')).rejects.toMatchObject({
      errorCode: 'INVALID_CREDENTIALS',
      statusCode: 401,
    });
  });

  it('throws the SAME error code for wrong password as for nonexistent user (prevents email enumeration)', async () => {
    const mockUser = buildMockUser();
    authRepository.findByEmail.mockResolvedValue(mockUser);
    mockComparePassword.mockResolvedValue(false);

    await expect(authService.login('patient@test.com', 'wrongpassword')).rejects.toMatchObject({
      errorCode: 'INVALID_CREDENTIALS', // identical code/message to the "no user" case above
      statusCode: 401,
    });
  });

  it('locks the account after reaching MAX_LOGIN_ATTEMPTS failed attempts', async () => {
    const mockUser = buildMockUser({ loginAttempts: 4 }); // one away from the limit of 5
    authRepository.findByEmail.mockResolvedValue(mockUser);
    mockComparePassword.mockResolvedValue(false);

    await expect(authService.login('patient@test.com', 'wrongpassword')).rejects.toMatchObject({
      errorCode: 'INVALID_CREDENTIALS',
    });

    expect(authRepository.lockAccount).toHaveBeenCalledWith('user123', expect.any(Date));
  });

  it('rejects login for a locked account with ACCOUNT_LOCKED, even with the correct password', async () => {
    const mockUser = buildMockUser({
      isLocked: true,
      lockUntil: new Date(Date.now() + 10 * 60 * 1000),
    });
    authRepository.findByEmail.mockResolvedValue(mockUser);

    await expect(authService.login('patient@test.com', 'correctpassword')).rejects.toMatchObject({
      errorCode: 'ACCOUNT_LOCKED',
      statusCode: 423,
    });

    // Password should never even be checked for a locked account
    expect(mockComparePassword).not.toHaveBeenCalled();
  });

  it('rejects login for a deactivated account', async () => {
    const mockUser = buildMockUser({ isActive: false });
    authRepository.findByEmail.mockResolvedValue(mockUser);

    await expect(authService.login('patient@test.com', 'correctpassword')).rejects.toMatchObject({
      errorCode: 'ACCOUNT_DEACTIVATED',
      statusCode: 403,
    });
  });

  it('successfully issues a token pair and resets login attempts on correct credentials', async () => {
    const mockUser = buildMockUser();
    authRepository.findByEmail.mockResolvedValue(mockUser);
    mockComparePassword.mockResolvedValue(true);
    authRepository.addRefreshToken.mockResolvedValue(mockUser);

    const result = await authService.login('patient@test.com', 'correctpassword', 'test-device');

    expect(result).toHaveProperty('accessToken');
    expect(result).toHaveProperty('refreshToken');
    expect(result.user).toEqual({ _id: 'user123', email: 'patient@test.com', role: 'patient' });
    expect(authRepository.resetLoginAttempts).toHaveBeenCalledWith('user123');
  });
});

describe('authService.refreshAccessToken', () => {
  beforeEach(() => jest.clearAllMocks());

  it('detects refresh token reuse and revokes ALL sessions when a valid JWT is not found in the DB', async () => {
    // Simulate: JWT signature is still cryptographically valid, but the token
    // was already rotated out of the DB (Part 4's rotation-on-use logic) —
    // this specific combination is the theft-detection signal.
    const jwt = require('jsonwebtoken');
    const { jwt: jwtConfig } = require('../../src/config/env');
    const validButRotatedToken = jwt.sign({ id: 'user123' }, jwtConfig.refreshSecret, { expiresIn: '7d' });

    authRepository.findByRefreshToken.mockResolvedValue(null); // not found = already rotated/stolen

    await expect(authService.refreshAccessToken(validButRotatedToken)).rejects.toMatchObject({
      errorCode: 'REFRESH_TOKEN_REUSE',
    });

    expect(authRepository.removeAllRefreshTokens).toHaveBeenCalledWith('user123');
  });
});