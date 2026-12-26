import { Router } from 'express';
import { Project, Deployment, Incident } from '../models/index.js';
import { adminOnly, ApiError } from '../middleware/index.js';
import * as s from '../services/index.js';

const router = Router();
const FIELDS = ['name', 'description', 'repositoryUrl', 'techStack', 'environment', 'members'];
router.get('/', async (req, res) => {
  const filter = s.visibleProjects(req.user);
  if (req.query.search) filter.name = s.searchRegex(req.query.search);
  if (req.query.environment) filter.environment = req.query.environment;
  res.json({ success: true, data: await s.paginate(Project, filter, req.query, 'owner') });
});
router.get('/:id', async (req, res) =>
  res.json({ success: true, data: await s.findProject(req.user, req.params.id) }));

router.post('/', adminOnly, async (req, res) => {
  const project = await Project.create({ ...s.pick(req.body, FIELDS), owner: req.user._id });
  await s.logActivity(req.user, 'created', 'project', project);
  res.status(201).json({ success: true, data: project });
});
router.patch('/:id', adminOnly, async (req, res) => {
  const project = await s.findProject(req.user, req.params.id);
  await project.set(s.pick(req.body, FIELDS)).save();
  await s.logActivity(req.user, 'updated', 'project', project);
  res.json({ success: true, data: project });
});
router.delete('/:id', adminOnly, async (req, res) => {
  const project = await s.findProject(req.user, req.params.id);
  const inUse = await Deployment.exists({ project: project._id }) || await Incident.exists({ project: project._id });
  if (inUse) throw new ApiError(409, 'Project has deployments or incidents');
  await project.deleteOne();
  res.json({ success: true, data: null });
});
export default router;
