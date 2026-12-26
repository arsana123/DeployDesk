import { createContext, useCallback, useContext, useEffect, useState } from 'react';
export const Auth = createContext();
export const useAuth = () => useContext(Auth);
export const Toast = createContext();
export const useToast = () => useContext(Toast);

export function useLoad(fn, key) {
  const [state, set] = useState({ loading: true });
  const [n, setN] = useState(0);
  useEffect(() => {
    let live = true;
    set((s) => ({ data: s.key === key ? s.data : undefined, key, loading: true }));
    fn().then((data) => live && set({ data, key }), (e) => live && set({ error: e.message, key }));
    return () => { live = false; };
  }, [key, n]);
  return { ...state, reload: useCallback(() => setN((v) => v + 1), []) };
}
export function State({ load, children }) {
  if (load.error) return <div className="card text-red-400">{load.error} <button className="underline" onClick={load.reload}>Retry</button></div>;
  if (!load.data) return <div className="card h-24 animate-pulse" />;
  return children(load.data);
}
export const label = (v) => String(v ?? '—').replaceAll('_', ' ');
export const show = (v) => Array.isArray(v) ? v.join(', ') || '—' : v?.name ?? (/^\d{4}-\d\d-\d\dT/.test(v) ? new Date(v).toLocaleString() : label(v || undefined));

export function Pager({ data, page, setPage }) {
  return <div className="flex items-center gap-3 text-sm">
    <button className="btn" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
    Page {page} of {data.pages || 1} ({data.total})
    <button className="btn" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</button>
  </div>;
}
export function Table({ rows, cols, render }) {
  if (!rows.length) return <div className="card text-slate-400">Nothing to show yet.</div>;
  return <div className="card overflow-x-auto"><table className="w-full text-left text-sm">
    <thead><tr>{cols.map((c) => <th key={c} className="p-2 capitalize text-slate-400">{c.replace(/([A-Z])/g, ' $1')}</th>)}</tr></thead>
    <tbody>{rows.map((r) => <tr key={r._id} className="border-t border-slate-800">
      {cols.map((c, i) => <td key={c} className="p-2">{render?.(r, c, i) ?? show(r[c])}</td>)}</tr>)}</tbody>
  </table></div>;
}
export function Form({ fields, initial = {}, onSubmit, submit = 'Save' }) {
  const start = (f) => {
    const v = initial[f.name];
    if (f.multiple) return v ?? [];
    return Array.isArray(v) ? v.join(', ') : v?._id ?? v ?? (f.options && !f.blank ? f.options[0]?.value ?? f.options[0] : '');
  };
  const [values, set] = useState(() => Object.fromEntries(fields.map((f) => [f.name, start(f)])));
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  async function send(e) {
    e.preventDefault(); setBusy(true);
    const body = Object.fromEntries(Object.entries(values).filter(([, v]) => v !== ''));
    if (typeof body.techStack === 'string') body.techStack = body.techStack.split(',').map((s) => s.trim()).filter(Boolean);
    try { await onSubmit(body); } catch (err) { toast(err.message, true); } finally { setBusy(false); }
  }
  return <form onSubmit={send} className="card grid2">{fields.map(({ name, options, area, blank, multiple, ...rest }) => {
    const props = { ...rest, name, multiple, className: 'input', value: values[name],
      onChange: (e) => set({ ...values, [name]: multiple ? [...e.target.selectedOptions].map((o) => o.value) : e.target.value }) };
    return <label key={name} className="text-sm capitalize">{name.replace(/([A-Z])/g, ' $1')}
      {options ? <select {...props}>{blank && <option value="">—</option>}{options.map((o) => <option key={o.value ?? o} value={o.value ?? o}>{o.label ?? label(o)}</option>)}</select>
        : area ? <textarea {...props} /> : <input {...props} />}
    </label>;
  })}<button className="btn self-end" disabled={busy}>{busy ? 'Saving…' : submit}</button></form>;
}
