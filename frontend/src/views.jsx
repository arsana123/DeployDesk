import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { http } from './api';
import { Form, Pager, State, Table, label, useAuth, useLoad, useToast } from './ui';

const link = (type) => (r, c, i) => i === 0 ? <Link className="text-sky-400 underline" to={`/${type}/${r._id}`}>{r[c]}</Link> : undefined;
const Chart = ({ title, data, keys = ['count'] }) => <div className="card"><h3 className="mb-2 font-medium">{title}</h3>
  {data.length ? <ResponsiveContainer height={220}><BarChart data={data}><XAxis dataKey="_id" /><YAxis allowDecimals={false} /><Tooltip contentStyle={{ background: '#0f172a' }} />
    {keys.map((k) => <Bar key={k} dataKey={k} fill={k === 'failed' ? '#ef4444' : '#0ea5e9'} />)}</BarChart></ResponsiveContainer> : <p className="text-slate-400">No data yet.</p>}</div>;

export function Dashboard() {
  const load = useLoad(() => http.get('/dashboard'), 'dash');
  const admin = useAuth().user.role === 'admin';
  return <State load={load}>{(d) => {
    const sum = (list, ...ids) => list.filter((x) => !ids.length || ids.includes(x._id)).reduce((n, x) => n + x.count, 0);
    const stats = { Projects: d.projects, Deployments: sum(d.deployments), Successful: sum(d.deployments, 'successful'), Failed: sum(d.deployments, 'failed'),
      'Active incidents': sum(d.incidents, 'open', 'investigating'), 'Resolved incidents': sum(d.incidents, 'resolved', 'closed') };
    return <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div><p className="eyebrow">Workspace</p><h1 className="page-title mt-1">Overview</h1>
          <p className="mt-1 text-sm text-slate-500">A snapshot of your projects, deployments, and incidents.</p>
        </div>
        <Link className="btn-secondary" to="/projects">View projects</Link>
      </header>
      {d.projects === 0 && <div className="card flex flex-wrap items-center gap-4 border-sky-900/70 bg-sky-950/20">
        <div className="mr-auto">
          <h2 className="font-medium text-slate-100">{admin ? 'Set up your first project' : 'No projects in your workspace yet'}</h2>
          <p className="mt-1 text-sm text-slate-400">{admin
            ? 'Create a project to organize deployments, incidents, and team access.'
            : 'Ask an admin to create a project and add you as a member to get started.'}</p>
        </div>
        {admin && <Link className="btn" to="/projects">Create a project</Link>}
      </div>}
      <section aria-label="Workspace metrics" className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {Object.entries(stats).map(([k, v]) => <div key={k} className="card">
          <p className="text-xs font-medium text-slate-500">{k}</p><p className="mt-2 text-3xl font-semibold tracking-tight text-white">{v}</p>
        </div>)}
      </section>
      <section className="grid gap-4 xl:grid-cols-2">
        <Chart title="Deployment outcomes" data={[...d.trend].reverse()} keys={['successful', 'failed']} />
        <Chart title="Incidents by severity" data={d.severity} />
      </section>
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2"><div><h2 className="text-lg font-semibold text-slate-100">Recent deployments</h2><p className="text-sm text-slate-500">Latest deployment activity across your projects.</p></div><Link className="text-sm font-medium text-sky-300 hover:text-sky-200" to="/deployments">All deployments</Link></div>
        <Table rows={d.recentDeployments} cols={['version', 'project', 'status', 'createdAt']} render={link('deployments')} />
      </section>
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2"><div><h2 className="text-lg font-semibold text-slate-100">Recent incidents</h2><p className="text-sm text-slate-500">Latest reported issues and follow-ups.</p></div><Link className="text-sm font-medium text-sky-300 hover:text-sky-200" to="/incidents">All incidents</Link></div>
        <Table rows={d.recentIncidents} cols={['title', 'severity', 'status', 'createdAt']} render={link('incidents')} />
      </section>
    </div>;
  }}</State>;
}
function Records({ title, url, params, cols, type }) {
  const [page, setPage] = useState(1);
  const load = useLoad(() => http.get(url, { params: { ...params, page } }), title + page + JSON.stringify(params));
  return <section className="space-y-2"><h3 className="font-medium">{title}</h3><State load={load}>{(d) => <>
    <Table rows={d.items} cols={cols} render={type && link(type)} /><Pager data={d} page={page} setPage={setPage} /></>}</State></section>;
}
export function Insights() {
  const admin = useAuth().user.role === 'admin';
  const inc = ['title', 'project', 'severity', 'createdAt'];
  const dep = ['version', 'project', 'status', 'errorMessage', 'createdAt'];
  return <div className="space-y-5">
    <Records title="Failed deployments" url="/deployments" params={{ status: 'failed' }} cols={dep} type="deployments" />
    <Records title="Open critical incidents" url="/incidents" params={{ status: 'open', severity: 'critical' }} cols={inc} type="incidents" />
    <Records title="Critical incidents under investigation" url="/incidents" params={{ status: 'investigating', severity: 'critical' }} cols={inc} type="incidents" />
    <Records title="Recent deployments" url="/deployments" cols={dep} type="deployments" />
    <Records title="Resolved incidents" url="/incidents" params={{ status: 'resolved' }} cols={inc} type="incidents" />
    <Records title="Closed incidents" url="/incidents" params={{ status: 'closed' }} cols={inc} type="incidents" />
    {admin && <Records title="Recent activity" url="/activities" cols={['description', 'createdAt']} />}
  </div>;
}
export function Activities() {
  const [entityType, set] = useState('');
  return <div className="space-y-3"><select aria-label="type" className="input !w-48" onChange={(e) => set(e.target.value)}>
    <option value="">All types</option>{['project', 'deployment', 'incident', 'user'].map((t) => <option key={t}>{t}</option>)}</select>
    <Records key={entityType} title="Activity logs" url="/activities" params={entityType ? { entityType } : {}} cols={['user', 'description', 'createdAt']} /></div>;
}
export function Users() {
  const [q, setQ] = useState({ page: 1, search: '' });
  const load = useLoad(() => http.get('/users', { params: q }), JSON.stringify(q));
  const toast = useToast();
  const me = useAuth().user.id;
  const run = async (fn) => { try { await fn(); toast('Done'); load.reload(); } catch (e) { toast(e.message, true); } };
  return <div className="space-y-3"><input className="input !w-64" placeholder="Search by name" onChange={(e) => setQ({ page: 1, search: e.target.value })} />
    <State load={load}>{(d) => <><Table rows={d.items} cols={['name', 'email', 'role', 'actions']} render={(u, c) => c !== 'actions' ? undefined : u._id === me ? 'You' : <span className="flex gap-2">
      <button className="btn" onClick={() => run(() => http.patch(`/users/${u._id}`, { role: u.role === 'admin' ? 'developer' : 'admin' }))}>Make {u.role === 'admin' ? 'developer' : 'admin'}</button>
      <button className="btn !bg-red-700" onClick={() => confirm(`Delete ${label(u.name)}?`) && run(() => http.delete(`/users/${u._id}`))}>Delete</button></span>} />
      <Pager data={d} page={q.page} setPage={(page) => setQ({ ...q, page })} /></>}</State></div>;
}
export function Login({ register }) {
  const { signIn } = useAuth();
  const fields = [...(register ? [{ name: 'name', required: true, maxLength: 80 }] : []), { name: 'email', type: 'email', required: true }, { name: 'password', type: 'password', required: true, minLength: 8 }];
  return <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-5 py-12">
    <div className="mb-7 text-center">
      <p className="mb-3 text-sm font-semibold tracking-wide text-sky-400">DEPLOYDESK</p>
      <h1 className="text-2xl font-semibold tracking-tight text-white">{register ? 'Create your account' : 'Welcome back'}</h1>
      <p className="mt-2 text-sm text-slate-400">{register ? 'Get started managing your engineering work.' : 'Sign in to your engineering workspace.'}</p>
    </div>
    <Form key={String(register)} layout="stacked" fields={fields} submit={register ? 'Create account' : 'Log in'} onSubmit={async (b) => signIn(await http.post(`/auth/${register ? 'register' : 'login'}`, b))} />
    <p className="mt-5 text-center text-sm text-slate-400"><Link className="font-medium text-sky-400 hover:text-sky-300" to={register ? '/login' : '/register'}>{register ? 'Have an account? Log in' : 'Create an account'}</Link></p>
  </main>;
}
export function Profile() {
  const { user } = useAuth();
  return <div className="card"><h2 className="text-xl">{user.name}</h2><p>{user.email}</p><p className="capitalize">{user.role}</p></div>;
}
