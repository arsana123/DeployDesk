import mongoose from 'mongoose';
const { Schema, model } = mongoose;
const ref = (name, required = false) => ({ type: Schema.Types.ObjectId, ref: name, required });
const text = (max = 200) => ({ type: String, required: true, trim: true, maxlength: max });
const choice = (values, def) => ({ type: String, enum: values, default: def });
const opts = { timestamps: true };
export const ENVIRONMENTS = ['development', 'staging', 'production'];

export const User = model('User', new Schema({
  name: text(80),
  email: { ...text(), unique: true, lowercase: true },
  password: { type: String, required: true, select: false },
  role: choice(['admin', 'developer'], 'developer'),
}, opts));

export const Project = model('Project', new Schema({
  name: text(100), description: text(2000), repositoryUrl: String, techStack: [String],
  environment: choice(ENVIRONMENTS, 'development'),
  owner: ref('User', true), members: [ref('User')],
}, opts));

const deployment = new Schema({
  project: ref('Project', true), version: text(40), branch: text(100), commitMessage: text(500),
  environment: choice(ENVIRONMENTS, 'development'),
  status: choice(['pending', 'running', 'successful', 'failed', 'rolled_back'], 'pending'),
  triggeredBy: ref('User', true), completedAt: Date, errorMessage: String,
}, opts);
deployment.index({ project: 1, status: 1, createdAt: -1 });
export const Deployment = model('Deployment', deployment);

const incident = new Schema({
  title: text(), description: text(4000), project: ref('Project', true),
  severity: choice(['low', 'medium', 'high', 'critical'], 'medium'),
  status: choice(['open', 'investigating', 'resolved', 'closed'], 'open'),
  assignee: ref('User'), resolutionNotes: String, resolvedAt: Date,
}, opts);
incident.index({ project: 1, status: 1, severity: 1 });
export const Incident = model('Incident', incident);

export const ActivityLog = model('ActivityLog', new Schema({
  user: ref('User', true), action: String, entityType: String,
  entityId: Schema.Types.ObjectId, description: String,
}, opts));
