module.exports = {
  testEnvironment: 'node',
  setupFilesAfterEnv: ['./tests/setup/testDb.js'],
  testMatch: ['**/tests/**/*.test.js'],
  coveragePathIgnorePatterns: ['/node_modules/', '/tests/'],
  collectCoverageFrom: [
    'src/**/*.js',
    '!src/server.js', // bootstrap file, not meaningfully unit-testable
  ],
  testTimeout: 15000, // mongodb-memory-server's first-run binary download can be slow
  verbose: true,
};