import { test, expect } from 'vitest';
import request from 'supertest';
import app from '../app.js';
import { canTransition } from '../services/index.js';

test('protected routes need a token', async () => {
  for (const path of ['/api/projects', '/api/dashboard']) expect((await request(app).get(path)).status).toBe(401);
});
test('registration and login reject bad input', async () => {
  expect((await request(app).post('/api/auth/register').send({ email: 'x', password: '12345678' })).status).toBe(400);
  expect((await request(app).post('/api/auth/login').send({ email: { $ne: null }, password: '12345678' })).status).toBe(400);
});
test('deployment transitions are controlled', () => {
  expect(canTransition('pending', 'running')).toBe(true);
  expect(canTransition('failed', 'successful')).toBe(false);
  expect(canTransition('pending', 'successful')).toBe(false);
});
