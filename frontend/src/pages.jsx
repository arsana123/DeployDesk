import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { http } from './api';
import { RESOURCES } from './resources';
import { Form, Pager, State, Table, label, show, useAuth, useLoad, useToast } from './ui';

const useLookups = (admin) => useLoad(async () => ({
  projects: (await http.get('/projects', { params: { limit: 100 } })).items,
  users: admin ? (await http.get('/users', { params: { limit: 100 } })).items : [],
}), 'lookups');

export function List({ type, fixed = {} }) {
  const cfg = RESOURCES[type];
  const admin = useAuth().user.role === 'admin';
  const [query, setQuery] = useState({ page: 1 });
  const [adding, setAdding] = useState(false);
  const toast = useToast();
  const params = Object.fromEntries(Object.entries({ ...query, ...fixed }).filter(([, v]) => v));
  const list = useLoad(() => http.get(`/${type}`, { params }), type + JSON.stringify(params));
  const lookups = useLookups(admin);
  const needsProject = ['deployments', 'incidents'].includes(type) && !fixed.project;
  const noProjects = needsProject && lookups.data && lookups.data.projects.length === 0;
  const dataEmpty = list.data?.items?.length === 0;
  const change = (k, v) => setQuery({ ...query, [k]: v, page: 1 });
  return <section className="space-y-3">
    <div className="flex flex-wrap items-center gap-3">
      <div className="mr-auto"><h2 className="page-title capitalize">{type}</h2>
        <p className="mt-1 text-sm text-slate-500">{type === 'projects' ? 'Manage project spaces and team access.' : `Track and manage project ${type}.`}</p>
      </div>
      {cfg.search && <input className="input !w-48" placeholder="Search" onChange={(e) => change('search', e.target.value)} />}
      {Object.entries(cfg.filters).map(([k, values]) => <select key={k} aria-label={k} className="input !w-40" onChange={(e) => change(k, e.target.value)}>
        <option value="">Any {k}</option>{values.map((v) => <option key={v} value={v}>{label(v)}</option>)}</select>)}
      {(admin || !cfg.adminWrite) && <button className="btn" disabled={Boolean(noProjects)} onClick={() => setAdding(!adding)}>{adding ? 'Cancel' : `New ${type === 'projects' ? 'project' : type.slice(0, -1)}`}</button>}
    </div>
    {noProjects && <div className="card border-amber-900/70">
      <h3 className="font-medium text-amber-200">No projects available</h3>
      <p className="mt-1 text-sm text-slate-400">{admin
        ? 'Create a project before adding deployments or incidents.'
        : 'You need project access before you can create deployments or report incidents. Ask an admin to add you to a project.'}</p>
      {admin && <Link className="btn mt-3" to="/projects">Go to Projects</Link>}
    </div>}
    {adding && <State load={lookups}>{(l) => needsProject && l.projects.length === 0
      ? <div className="card text-sm text-slate-400">There are no accessible projects to select. {admin
        ? <Link className="font-medium text-sky-300 underline underline-offset-4" to="/projects">Create a project first.</Link>
        : 'Ask an admin to create a project and add you as a member.'}</div>
      : <Form fields={cfg.fields(l)} initial={fixed} onSubmit={async (body) => {
        await http.post(`/${type}`, body); toast('Created'); setAdding(false); list.reload();
      }} />}</State>}
    <State load={list}>{(data) => <>
      {dataEmpty && type === 'projects' && <div className="card border-dashed border-slate-700 py-8 text-center">
        <h3 className="font-medium text-slate-200">{admin ? 'Create your first project' : 'No projects have been assigned to you'}</h3>
        <p className="mx-auto mt-1 max-w-lg text-sm text-slate-500">{admin
          ? 'Projects are the workspace for deployments, incident reports, and team access.'
          : 'Ask an administrator to add you as a project member. Projects you belong to will show up here.'}</p>
      </div>}
      <Table rows={data.items} cols={cfg.cols} emptyText={dataEmpty && type === 'projects' ? null : undefined} render={(r, c, i) => i === 0 ? <Link className="font-medium text-sky-300 underline decoration-sky-500/40 underline-offset-4 hover:text-sky-200" to={`/${type}/${r._id}`}>{r[c]}<span className="sr-only">, view details</span></Link> : undefined} />
      {data.items.length > 0 && <Pager data={data} page={query.page} setPage={(page) => setQuery({ ...query, page })} />}
    </>}</State>
  </section>;
}

export function Detail({ type }) {
  const { id } = useParams();
  const cfg = RESOURCES[type];
  const admin = useAuth().user.role === 'admin';
  const item = useLoad(() => http.get(`/${type}/${id}`), type + id);
  const lookups = useLookups(admin);
  const [editing, setEditing] = useState(false);
  const [reason, setReason] = useState('');
  const toast = useToast();
  const go = useNavigate();
  const run = async (fn, message) => {
    try { await fn(); toast(message); item.reload(); return true; } catch (e) { toast(e.message, true); }
  };
  const fields = cfg.editFields ?? (type === 'projects' ? cfg.fields : null);
  const next = { pending: ['running', 'failed'], running: ['successful', 'failed'], successful: ['rolled_back'] };
  return <State load={item}>{(d) => <section className="space-y-5">
    <div className="flex flex-wrap items-center gap-3">
      <Link to={`/${type}`} className="btn-secondary">Back to {type}</Link>
      <div className="min-w-0 flex-1">
        <p className="eyebrow">{type.slice(0, -1)} details</p>
        <h2 className="page-title mt-1 break-words">{d.name ?? d.title ?? d.version}</h2>
      </div>
      {type === 'projects' && <span className="rounded-full border border-sky-800 bg-sky-950/60 px-3 py-1 text-xs font-medium capitalize text-sky-300">{label(d.environment)}</span>}
    </div>
    {type === 'projects' ? <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(240px,1fr)]">
      <div className="card space-y-4">
        <div><h3 className="eyebrow">About this project</h3><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-300">{d.description || 'No project description has been added.'}</p></div>
        {d.repositoryUrl && <a className="inline-flex text-sm font-medium text-sky-300 underline decoration-sky-500/40 underline-offset-4 hover:text-sky-200" href={d.repositoryUrl} target="_blank" rel="noreferrer">Open repository</a>}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
        <div className="card"><p className="eyebrow">Technology stack</p><p className="mt-2 text-sm text-slate-200">{Array.isArray(d.techStack) && d.techStack.length ? d.techStack.join(' · ') : 'Not specified'}</p></div>
        <div className="card"><p className="eyebrow">Team</p><p className="mt-2 text-sm text-slate-200">{Array.isArray(d.members) ? d.members.length : 0} project members</p><p className="mt-1 text-xs text-slate-500">The project owner is managed by an administrator.</p></div>
        <div className="card"><p className="eyebrow">Created</p><p className="mt-2 text-sm text-slate-200">{show(d.createdAt)}</p></div>
      </div>
    </div> : <dl className="card grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{[...cfg.cols, ...(cfg.detail ?? [])].filter((c, i, all) => all.indexOf(c) === i).map((c) =>
      <div key={c} className="min-w-0"><dt className="eyebrow">{c.replace(/([A-Z])/g, ' $1')}</dt><dd className="mt-1 break-words text-sm text-slate-200">{show(d[c])}</dd></div>)}</dl>}
    {type === 'deployments' && next[d.status] && <div className="card flex flex-wrap gap-2">
      <input className="input !w-64" placeholder="Error message (to mark failed)" value={reason} onChange={(e) => setReason(e.target.value)} />
      {next[d.status].map((status) => <button key={status} className="btn" onClick={() => run(() => http.patch(`/deployments/${id}/status`,
        { status, errorMessage: status === 'failed' ? reason : undefined }), 'Status updated')}>Mark {label(status)}</button>)}
      <p className="w-full text-xs text-slate-500">Simulated: no infrastructure is changed.</p>
    </div>}
    <div className="flex flex-wrap gap-2">
      {fields && (admin || !cfg.adminWrite) && <button className="btn-secondary" onClick={() => setEditing(!editing)}>{editing ? 'Cancel editing' : `Edit ${type === 'projects' ? 'project' : 'incident'}`}</button>}
      {admin && type !== 'deployments' && <button className="btn-danger" onClick={async () => {
        if (!confirm('Delete permanently?')) return;
        try { await http.delete(`/${type}/${id}`); toast('Deleted'); go(`/${type}`); } catch (e) { toast(e.message, true); }
      }}>Delete</button>}
    </div>
    {editing && <State load={lookups}>{(l) => <Form fields={fields(l, admin)} initial={d} onSubmit={async (body) => {
      await http.patch(`/${type}/${id}`, body); toast('Saved'); setEditing(false); item.reload();
    }} />}</State>}
    {type === 'projects' && <div className="grid gap-6">
      <div className="border-t border-slate-800 pt-5"><List key={`d${id}`} type="deployments" fixed={{ project: id }} /></div>
      <div className="border-t border-slate-800 pt-5"><List key={`i${id}`} type="incidents" fixed={{ project: id }} /></div>
    </div>}
  </section>}</State>;
}
