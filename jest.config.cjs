module.exports = {
  testEnvironment: 'node',
  testMatch: ['<rootDir>/tests/*.spec.ts'],
  transform: { '^.+\\.ts$': '<rootDir>/tests/jest-transform.cjs' },
};
