import { Router } from 'express';
import { Project, Deployment, Incident, ActivityLog, User } from '../models/index.js';
import { ApiError, adminOnly } from '../middleware/index.js';
import * as s from '../services/index.js';

const router = Router();
const scope = async (user) => ({ project: { $in: await Project.find(s.visibleProjects(user)).distinct('_id') } });
async function findScoped(Model, user, id) {
  const doc = await Model.findOne({ _id: id, ...(await scope(user)) });
  if (!doc) throw new ApiError(404, 'Record not found');
  return doc;
}
for (const [path, Model, filters] of [
  ['deployments', Deployment, ['project', 'status', 'environment']],
  ['incidents', Incident, ['project', 'status', 'severity']],
]) {
  router.get(`/${path}`, async (req, res) => {
    const conditions = [await scope(req.user), s.pick(req.query, filters)];
    if (req.query.search && path === 'incidents') conditions.push({ title: s.searchRegex(req.query.search) });
    res.json({ success: true, data: await s.paginate(Model, { $and: conditions }, req.query, 'project') });
  });
  router.get(`/${path}/:id`, async (req, res) =>
    res.json({ success: true, data: await (await findScoped(Model, req.user, req.params.id)).populate(path === 'incidents' ? ['project', 'assignee'] : ['project', 'triggeredBy'], 'name') }));
}
router.post('/deployments', async (req, res) => {
  await s.findProject(req.user, req.body?.project);
  const doc = await Deployment.create({
    ...s.pick(req.body, ['project', 'version', 'branch', 'commitMessage', 'environment']), triggeredBy: req.user._id,
  });
  await s.logActivity(req.user, 'triggered', 'deployment', doc);
  res.status(201).json({ success: true, data: doc });
});
// Simulated: status changes are manual and no infrastructure is touched.
router.patch('/deployments/:id/status', async (req, res) => {
  const current = await findScoped(Deployment, req.user, req.params.id);
  const { status, errorMessage } = req.body ?? {};
  if (!s.canTransition(current.status, status)) throw new ApiError(409, `Cannot move ${current.status} to ${status}`);
  if (status === 'failed' && !errorMessage) throw new ApiError(400, 'errorMessage is required');
  const doc = await Deployment.findOneAndUpdate(
    { _id: current._id, status: current.status },
    { status, errorMessage, ...(status !== 'running' && { completedAt: new Date() }) },
    { returnDocument: 'after' },
  );
  if (!doc) throw new ApiError(409, 'Status changed, retry');
  await s.logActivity(req.user, `marked ${status}`, 'deployment', doc);
  res.json({ success: true, data: doc });
});
router.post('/incidents', async (req, res) => {
  await s.findProject(req.user, req.body?.project);
  const doc = await Incident.create(s.pick(req.body, ['project', 'title', 'description', 'severity']));
  await s.logActivity(req.user, 'reported', 'incident', doc);
  res.status(201).json({ success: true, data: doc });
});
router.patch('/incidents/:id', async (req, res) => {
  const doc = await findScoped(Incident, req.user, req.params.id);
  const changes = s.pick(req.body, ['title', 'description', 'severity', 'status', 'resolutionNotes', 'assignee']);
  if (changes.assignee !== undefined) {
    if (req.user.role !== 'admin') throw new ApiError(403, 'Only admins assign incidents');
    if (changes.assignee !== null) {
      if (!(await User.exists({ _id: changes.assignee }))) throw new ApiError(400, 'Unknown assignee');
      if (!(await Project.exists({
        _id: doc.project,
        $or: [{ owner: changes.assignee }, { members: changes.assignee }],
      }))) throw new ApiError(400, 'Assignee must belong to the project');
    }
  }
  doc.set(changes);
  if (['resolved', 'closed'].includes(doc.status)) {
    if (!doc.resolutionNotes) throw new ApiError(400, 'resolutionNotes is required');
    doc.resolvedAt ??= new Date();
  } else doc.resolvedAt = undefined;
  await doc.save();
  await s.logActivity(req.user, 'updated', 'incident', doc);
  res.json({ success: true, data: doc });
});
router.get('/dashboard', async (req, res) => {
  const mine = await scope(req.user);
  const byField = (Model, field) => Model.aggregate([{ $match: mine }, { $group: { _id: `$${field}`, count: { $sum: 1 } } }]);
  const [projects, deployments, incidents, severity, recentDeployments, recentIncidents, trend] = await Promise.all([
    Project.countDocuments(s.visibleProjects(req.user)),
    byField(Deployment, 'status'), byField(Incident, 'status'), byField(Incident, 'severity'),
    Deployment.find(mine).sort({ createdAt: -1 }).limit(5).populate('project', 'name'),
    Incident.find(mine).sort({ createdAt: -1 }).limit(5),
    Deployment.aggregate([{ $match: mine }, { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
      successful: { $sum: { $cond: [{ $eq: ['$status', 'successful'] }, 1, 0] } },
      failed: { $sum: { $cond: [{ $eq: ['$status', 'failed'] }, 1, 0] } } } }, { $sort: { _id: -1 } }, { $limit: 14 }]),
  ]);
  res.json({ success: true, data: { projects, deployments, incidents, severity, recentDeployments, recentIncidents, trend } });
});
router.get('/activities', adminOnly, async (req, res) =>
  res.json({ success: true, data: await s.paginate(ActivityLog, s.pick(req.query, ['entityType']), req.query, 'user') }));
router.get('/users', adminOnly, async (req, res) =>
  res.json({ success: true, data: await s.paginate(User, req.query.search ? { name: s.searchRegex(req.query.search) } : {}, req.query) }));
router.delete('/incidents/:id', adminOnly, async (req, res) => {
  const doc = await findScoped(Incident, req.user, req.params.id);
  await doc.deleteOne();
  await s.logActivity(req.user, 'deleted', 'incident', doc);
  res.json({ success: true, data: null });
});
async function otherUser(req) {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found');
  if (user.id === req.user.id) throw new ApiError(400, 'You cannot change your own account');
  return user;
}
router.patch('/users/:id', adminOnly, async (req, res) => {
  const user = await otherUser(req);
  await user.set(s.pick(req.body, ['role'])).save();
  await s.logActivity(req.user, 'changed role of', 'user', user);
  res.json({ success: true, data: user });
});
router.delete('/users/:id', adminOnly, async (req, res) => {
  const user = await otherUser(req);
  const id = user._id;
  const used = await Project.exists({ $or: [{ owner: id }, { members: id }] }) || await Deployment.exists({ triggeredBy: id })
    || await Incident.exists({ assignee: id }) || await ActivityLog.exists({ user: id });
  if (used) throw new ApiError(409, 'User is referenced by existing records');
  await user.deleteOne();
  await s.logActivity(req.user, 'deleted', 'user', user);
  res.json({ success: true, data: null });
});
export default router;
