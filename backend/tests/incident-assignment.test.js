import { beforeEach, expect, test, vi } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';

const models = vi.hoisted(() => ({
  ActivityLog: { create: vi.fn() },
  Deployment: {},
  Incident: { findOne: vi.fn() },
  Project: { exists: vi.fn(), find: vi.fn() },
  User: { exists: vi.fn(), findById: vi.fn() },
}));

vi.mock('../models/index.js', () => models);

import app from '../app.js';

const projectId = 'project-1';
const ownerId = 'owner-1';
const memberId = 'member-1';
const outsiderId = 'outsider-1';
const users = {
  admin: { _id: 'admin-1', name: 'Admin', role: 'admin' },
  [ownerId]: { _id: ownerId, name: 'Owner', role: 'developer' },
  [memberId]: { _id: memberId, name: 'Member', role: 'developer' },
  [outsiderId]: { _id: outsiderId, name: 'Outsider', role: 'developer' },
};

let incident;

const tokenFor = (id) => jwt.sign({ id }, process.env.JWT_SECRET);
const assign = (userId, assignee) =>
  request(app)
    .patch('/api/incidents/incident-1')
    .set('Authorization', `Bearer ${tokenFor(userId)}`)
    .send({ assignee });

beforeEach(() => {
  process.env.JWT_SECRET = 'test-secret';
  vi.clearAllMocks();
  incident = {
    _id: 'incident-1',
    project: projectId,
    status: 'open',
    set(changes) { Object.assign(this, changes); },
    async save() {},
  };
  models.User.findById.mockImplementation(async (id) => users[id] ?? null);
  models.User.exists.mockImplementation(async ({ _id }) => Boolean(users[_id]));
  models.Project.find.mockReturnValue({ distinct: async () => [projectId] });
  models.Project.exists.mockImplementation(async ({ _id, $or }) =>
    _id === projectId && $or.some((condition) =>
      condition.owner === ownerId || condition.members === memberId));
  models.Incident.findOne.mockResolvedValue(incident);
  models.ActivityLog.create.mockResolvedValue({});
});

test('admin can assign the project owner', async () => {
  const response = await assign('admin', ownerId);
  expect(response.status).toBe(200);
  expect(response.body.data.assignee).toBe(ownerId);
});

test('admin can assign a project member', async () => {
  const response = await assign('admin', memberId);
  expect(response.status).toBe(200);
  expect(response.body.data.assignee).toBe(memberId);
});

test('admin cannot assign a user outside the project', async () => {
  const response = await assign('admin', outsiderId);
  expect(response.status).toBe(400);
});

test('admin cannot assign a nonexistent user', async () => {
  const response = await assign('admin', 'missing-user');
  expect(response.status).toBe(400);
});

test('non-admin cannot assign an incident', async () => {
  const response = await assign(memberId, ownerId);
  expect(response.status).toBe(403);
});
