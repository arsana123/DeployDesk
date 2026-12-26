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
  return <State load={load}>{(d) => {
    const sum = (list, ...ids) => list.filter((x) => !ids.length || ids.includes(x._id)).reduce((n, x) => n + x.count, 0);
    const stats = { Projects: d.projects, Deployments: sum(d.deployments), Successful: sum(d.deployments, 'successful'), Failed: sum(d.deployments, 'failed'),
      'Active incidents': sum(d.incidents, 'open', 'investigating'), 'Resolved incidents': sum(d.incidents, 'resolved', 'closed') };
    return <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">{Object.entries(stats).map(([k, v]) => <div key={k} className="card"><p className="text-xs text-slate-400">{k}</p><p className="text-2xl font-semibold">{v}</p></div>)}</div>
      <div className="grid2"><Chart title="Deployment results (last 14 active days)" data={[...d.trend].reverse()} keys={['successful', 'failed']} /><Chart title="Incident severity" data={d.severity} /></div>
      <h3>Recent deployments</h3><Table rows={d.recentDeployments} cols={['version', 'project', 'status', 'createdAt']} render={link('deployments')} />
      <h3>Recent incidents</h3><Table rows={d.recentIncidents} cols={['title', 'severity', 'status', 'createdAt']} render={link('incidents')} />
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
  return <main className="mx-auto max-w-xl space-y-3 p-6"><h1 className="text-2xl font-semibold">DeployDesk — {register ? 'Register' : 'Log in'}</h1>
    <Form key={String(register)} fields={fields} submit={register ? 'Create account' : 'Log in'} onSubmit={async (b) => signIn(await http.post(`/auth/${register ? 'register' : 'login'}`, b))} />
    <Link className="text-sky-400 underline" to={register ? '/login' : '/register'}>{register ? 'Have an account? Log in' : 'Create an account'}</Link></main>;
}
export function Profile() {
  const { user } = useAuth();
  return <div className="card"><h2 className="text-xl">{user.name}</h2><p>{user.email}</p><p className="capitalize">{user.role}</p></div>;
}
