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
  const change = (k, v) => setQuery({ ...query, [k]: v, page: 1 });
  return <section className="space-y-3">
    <div className="flex flex-wrap gap-2">
      <h2 className="mr-auto text-xl font-semibold capitalize">{type}</h2>
      {cfg.search && <input className="input !w-48" placeholder="Search" onChange={(e) => change('search', e.target.value)} />}
      {Object.entries(cfg.filters).map(([k, values]) => <select key={k} aria-label={k} className="input !w-40" onChange={(e) => change(k, e.target.value)}>
        <option value="">Any {k}</option>{values.map((v) => <option key={v} value={v}>{label(v)}</option>)}</select>)}
      {(admin || !cfg.adminWrite) && <button className="btn" onClick={() => setAdding(!adding)}>{adding ? 'Cancel' : 'New'}</button>}
    </div>
    {adding && <State load={lookups}>{(l) => <Form fields={cfg.fields(l)} initial={fixed} onSubmit={async (body) => {
      await http.post(`/${type}`, body); toast('Created'); setAdding(false); list.reload();
    }} />}</State>}
    <State load={list}>{(data) => <>
      <Table rows={data.items} cols={cfg.cols} render={(r, c, i) => i === 0 ? <Link className="text-sky-400 underline" to={`/${type}/${r._id}`}>{r[c]}</Link> : undefined} />
      <Pager data={data} page={query.page} setPage={(page) => setQuery({ ...query, page })} />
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
  return <State load={item}>{(d) => <section className="space-y-3">
    <h2 className="text-xl font-semibold">{d.name ?? d.title ?? d.version}</h2>
    <dl className="card grid2">{[...cfg.cols, ...(cfg.detail ?? ['description', 'repositoryUrl'])].map((c) =>
      <div key={c}><dt className="text-xs uppercase text-slate-500">{c}</dt><dd className="break-words">{show(d[c])}</dd></div>)}</dl>
    {type === 'deployments' && next[d.status] && <div className="card flex flex-wrap gap-2">
      <input className="input !w-64" placeholder="Error message (to mark failed)" value={reason} onChange={(e) => setReason(e.target.value)} />
      {next[d.status].map((status) => <button key={status} className="btn" onClick={() => run(() => http.patch(`/deployments/${id}/status`,
        { status, errorMessage: status === 'failed' ? reason : undefined }), 'Status updated')}>Mark {label(status)}</button>)}
      <p className="w-full text-xs text-slate-500">Simulated: no infrastructure is changed.</p>
    </div>}
    <div className="flex gap-2">
      {fields && (admin || !cfg.adminWrite) && <button className="btn" onClick={() => setEditing(!editing)}>{editing ? 'Cancel' : 'Edit'}</button>}
      {admin && type !== 'deployments' && <button className="btn !bg-red-700" onClick={async () => {
        if (!confirm('Delete permanently?')) return;
        try { await http.delete(`/${type}/${id}`); toast('Deleted'); go(`/${type}`); } catch (e) { toast(e.message, true); }
      }}>Delete</button>}
    </div>
    {editing && <State load={lookups}>{(l) => <Form fields={fields(l, admin)} initial={d} onSubmit={async (body) => {
      await http.patch(`/${type}/${id}`, body); toast('Saved'); setEditing(false); item.reload();
    }} />}</State>}
    {type === 'projects' && <><List key={`d${id}`} type="deployments" fixed={{ project: id }} /><List key={`i${id}`} type="incidents" fixed={{ project: id }} /></>}
  </section>}</State>;
}
