import { test, expect } from 'vitest';
import { validateEnvironment } from '../config/env.js';

const example = {
  NODE_ENV: 'production',
  JWT_SECRET: 'replace-with-a-long-random-string',
  ADMIN_EMAIL: 'admin@example.com',
  ADMIN_PASSWORD: 'change-me-please',
};

test('production rejects the example JWT secret', () => {
  expect(() => validateEnvironment(example)).toThrow('JWT_SECRET');
  expect(() => validateEnvironment({ ...example, JWT_SECRET: '' })).toThrow('JWT_SECRET');
});

test('production rejects missing and example admin credentials', () => {
  const safeSecret = 'a-private-production-secret';
  expect(() => validateEnvironment({ ...example, JWT_SECRET: safeSecret, ADMIN_EMAIL: 'admin@example.com' })).toThrow('ADMIN_EMAIL');
  expect(() => validateEnvironment({ ...example, JWT_SECRET: safeSecret, ADMIN_EMAIL: ' Admin@Example.com ' })).toThrow('ADMIN_EMAIL');
  expect(() => validateEnvironment({ ...example, JWT_SECRET: safeSecret, ADMIN_EMAIL: '' })).toThrow('ADMIN_EMAIL');
  expect(() => validateEnvironment({ ...example, JWT_SECRET: safeSecret, ADMIN_PASSWORD: 'change-me-please' })).toThrow('ADMIN_PASSWORD');
  expect(() => validateEnvironment({ ...example, JWT_SECRET: safeSecret, ADMIN_PASSWORD: '' })).toThrow('ADMIN_PASSWORD');
});

test('production accepts configured credentials', () => {
  expect(() => validateEnvironment({
    NODE_ENV: 'production',
    JWT_SECRET: 'a-private-production-secret',
    ADMIN_EMAIL: 'ops@example.org',
    ADMIN_PASSWORD: 'a-private-admin-password',
  })).not.toThrow();
});

test('non-production environments may use example credentials', () => {
  expect(() => validateEnvironment({ ...example, NODE_ENV: 'development' })).not.toThrow();
  expect(() => validateEnvironment({ ...example, NODE_ENV: 'test' })).not.toThrow();
});
