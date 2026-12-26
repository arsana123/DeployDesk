const env = ['development', 'staging', 'production'];
const severity = ['low', 'medium', 'high', 'critical'];
const text = (name, maxLength = 200, extra) => ({ name, maxLength, required: true, ...extra });
const opts = (list) => list.map((x) => ({ value: x._id, label: x.name }));
const projectField = (l) => ({
  name: 'project', required: true, blank: true, blankLabel: 'Select a project', options: opts(l.projects),
  hint: 'Choose a project you can access.',
});

export const RESOURCES = {
  projects: {
    cols: ['name', 'environment', 'techStack', 'createdAt'], search: true, filters: { environment: env }, adminWrite: true,
    detail: ['description', 'repositoryUrl', 'environment', 'techStack', 'createdAt'],
    fields: (l) => [text('name', 100), text('description', 2000, { area: true }), { name: 'repositoryUrl', type: 'url', hint: 'Link to the project repository.' }, { name: 'techStack', placeholder: 'React, Node', hint: 'Separate technologies with commas.' },
      { name: 'environment', options: env }, { name: 'members', multiple: true, options: opts(l.users), hint: 'Select the developers who can access this project.' }],
  },
  deployments: {
    cols: ['version', 'project', 'environment', 'branch', 'status', 'createdAt'], detail: ['commitMessage', 'triggeredBy', 'completedAt', 'errorMessage'],
    filters: { status: ['pending', 'running', 'successful', 'failed', 'rolled_back'], environment: env },
    fields: (l) => [projectField(l), text('version', 40), text('branch', 100), text('commitMessage', 500), { name: 'environment', options: env }],
  },
  incidents: {
    cols: ['title', 'project', 'severity', 'status', 'createdAt'], search: true, detail: ['description', 'assignee', 'resolutionNotes', 'resolvedAt'],
    filters: { status: ['open', 'investigating', 'resolved', 'closed'], severity },
    fields: (l) => [projectField(l), text('title'), text('description', 4000, { area: true }), { name: 'severity', options: severity }],
    editFields: (l, admin) => [text('title'), text('description', 4000, { area: true }), { name: 'severity', options: severity },
      { name: 'status', options: ['open', 'investigating', 'resolved', 'closed'] }, { name: 'resolutionNotes', area: true, hint: 'Required when resolving or closing an incident.' },
      ...(admin ? [{ name: 'assignee', blank: true, blankLabel: 'Unassigned', options: opts(l.users), hint: 'Only project owners and members can be assigned.' }] : [])],
  },
};
