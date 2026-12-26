// Needs the API, the Vite dev server and a seeded admin running.
import assert from 'node:assert/strict';
const call = async (method, url, token, body) => {
  const r = await fetch('http://localhost:5173/api' + url, { method, headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) }, body: body && JSON.stringify(body) });
  return { status: r.status, ...(await r.json()) };
};
const ok = async (name, expected, ...args) => { const r = await call(...args); assert.equal(r.status, expected, `${name}: ${r.status} ${r.message}`); console.log('PASS', name); return r.data; };
const email = `dev${Date.now()}@x.com`, password = 'password123';
const dev = await ok('register', 201, 'POST', '/auth/register', null, { name: 'Dev', email, password });
const outsider = await ok('register outsider', 201, 'POST', '/auth/register', null, {
  name: 'Outsider', email: `outsider${Date.now()}@x.com`, password,
});
await ok('duplicate email', 409, 'POST', '/auth/register', null, { name: 'Dev', email, password });
await ok('wrong password', 401, 'POST', '/auth/login', null, { email, password: 'wrongpass1' });
const A = (await ok('admin login', 200, 'POST', '/auth/login', null, { email: 'admin@example.com', password: 'change-me-please' })).token;
const D = dev.token, O = outsider.token;
await ok('developer cannot create project', 403, 'POST', '/projects', D, {});
const p = await ok('create project', 201, 'POST', '/projects', A, { name: 'API', description: 'x', techStack: ['Node'], members: [] });
await ok('unassigned developer blocked', 404, 'GET', `/projects/${p._id}`, D);
await ok('update project', 200, 'PATCH', `/projects/${p._id}`, A, { members: [dev.user.id] });
await ok('search projects', 200, 'GET', '/projects?search=AP&environment=development&page=1', D);
const d = await ok('create deployment', 201, 'POST', '/deployments', D, { project: p._id, version: '1.0', branch: 'main', commitMessage: 'init' });
await ok('invalid transition', 409, 'PATCH', `/deployments/${d._id}/status`, D, { status: 'successful' });
await ok('running', 200, 'PATCH', `/deployments/${d._id}/status`, D, { status: 'running' });
await ok('failed', 200, 'PATCH', `/deployments/${d._id}/status`, D, { status: 'failed', errorMessage: 'boom' });
await ok('deployment detail', 200, 'GET', `/deployments/${d._id}`, D);
await ok('filter deployments', 200, 'GET', `/deployments?project=${p._id}&status=failed`, D);
const i = await ok('report incident', 201, 'POST', '/incidents', D, { project: p._id, title: 'Down', description: 'x', severity: 'critical' });
await ok('developer cannot assign', 403, 'PATCH', `/incidents/${i._id}`, D, { assignee: dev.user.id });
const assignedOwner = await ok('assign project owner', 200, 'PATCH', `/incidents/${i._id}`, A, { assignee: p.owner });
assert.equal(assignedOwner.assignee, p.owner);
const assignedMember = await ok('assign project member', 200, 'PATCH', `/incidents/${i._id}`, A, { assignee: dev.user.id });
assert.equal(assignedMember.assignee, dev.user.id);
await ok('reject unrelated assignee', 400, 'PATCH', `/incidents/${i._id}`, A, { assignee: outsider.user.id });
await ok('reject unknown assignee', 400, 'PATCH', `/incidents/${i._id}`, A, { assignee: '000000000000000000000000' });
await ok('resolve needs notes', 400, 'PATCH', `/incidents/${i._id}`, D, { status: 'resolved' });
await ok('resolve', 200, 'PATCH', `/incidents/${i._id}`, D, { status: 'resolved', resolutionNotes: 'fixed' });
await ok('incident detail', 200, 'GET', `/incidents/${i._id}`, D);
const stats = await ok('dashboard', 200, 'GET', '/dashboard', D); assert.equal(stats.projects, 1); assert.equal(stats.trend[0].failed, 1);
await ok('activities', 200, 'GET', '/activities?entityType=incident', A);
await ok('search users', 200, 'GET', '/users?search=Dev', A);
await ok('change role', 200, 'PATCH', `/users/${dev.user.id}`, A, { role: 'developer' });
await ok('referenced user kept', 409, 'DELETE', `/users/${dev.user.id}`, A);
await ok('project in use kept', 409, 'DELETE', `/projects/${p._id}`, A);
await ok('delete incident', 200, 'DELETE', `/incidents/${i._id}`, A);
const empty = await ok('create empty project', 201, 'POST', '/projects', A, { name: 'Tmp', description: 'x' });
await ok('delete project', 200, 'DELETE', `/projects/${empty._id}`, A);
