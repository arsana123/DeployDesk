import { ActivityLog, Project } from '../models/index.js';
import { ApiError } from '../middleware/index.js';

const TRANSITIONS = {
  pending: ['running', 'failed'], running: ['successful', 'failed'],
  successful: ['rolled_back'], failed: [], rolled_back: [],
};
export const canTransition = (from, to) => TRANSITIONS[from]?.includes(to) ?? false;
export const pick = (source = {}, keys) =>
  Object.fromEntries(keys.filter((k) => source[k] !== undefined).map((k) => [k, source[k]]));

export const visibleProjects = (user) =>
  user.role === 'admin' ? {} : { $or: [{ owner: user._id }, { members: user._id }] };

export async function findProject(user, id) {
  const project = await Project.findOne({ _id: id, ...visibleProjects(user) });
  if (!project) throw new ApiError(404, 'Project not found');
  return project;
}
export const logActivity = (user, action, entityType, doc) => ActivityLog.create({
  user: user._id, action, entityType, entityId: doc._id, description: `${user.name} ${action} ${entityType}`,
});

export async function paginate(Model, filter, query, populate = '') {
  const page = Math.max(parseInt(query.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit) || 10, 1), 100);
  const [items, total] = await Promise.all([
    Model.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).populate(populate ? { path: populate, select: 'name' } : []),
    Model.countDocuments(filter),
  ]);
  return { items, total, page, pages: Math.ceil(total / limit) };
}
export const searchRegex = (q) => new RegExp(String(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
