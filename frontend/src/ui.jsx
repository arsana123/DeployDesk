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
  if (load.error) return <div className="card flex flex-wrap items-center justify-between gap-3 border-rose-900/70 text-sm text-rose-300">
    <span>{load.error}</span><button className="btn-secondary" onClick={load.reload}>Try again</button>
  </div>;
  if (!load.data) return <div aria-label="Loading" className="card h-28 animate-pulse bg-slate-900/60" />;
  return children(load.data);
}
export const label = (v) => String(v ?? '—').replaceAll('_', ' ');
export const show = (v) => Array.isArray(v) ? v.join(', ') || '—' : v?.name ?? (/^\d{4}-\d\d-\d\dT/.test(v) ? new Date(v).toLocaleString() : label(v || undefined));

export function Pager({ data, page, setPage }) {
  return <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate-400">
    <span>Page <span className="font-medium text-slate-200">{page}</span> of {data.pages || 1} <span className="text-slate-500">({data.total} total)</span></span>
    <div className="flex gap-2">
      <button className="btn-secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
      <button className="btn-secondary" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</button>
    </div>
  </div>;
}
export function Table({ rows, cols, render, emptyText = 'Nothing to show yet.' }) {
  if (!rows.length) return emptyText ? <div className="card py-8 text-center text-sm text-slate-400">{emptyText}</div> : null;
  return <div className="overflow-x-auto rounded-xl border border-slate-800/90 bg-slate-900/80">
    <table className="w-full min-w-max text-left text-sm">
    <thead className="bg-slate-900"><tr>{cols.map((c) => <th key={c} className="px-4 py-3 font-medium capitalize text-slate-400">{c.replace(/([A-Z])/g, ' $1')}</th>)}</tr></thead>
    <tbody>{rows.map((r) => <tr key={r._id} className="border-t border-slate-800 transition-colors hover:bg-slate-800/30">
      {cols.map((c, i) => <td key={c} className="px-4 py-3 text-slate-300">{render?.(r, c, i) ?? show(r[c])}</td>)}</tr>)}</tbody>
  </table></div>;
}
export function Form({ fields, initial = {}, onSubmit, submit = 'Save', layout = 'columns' }) {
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
  return <form onSubmit={send} className={`card grid gap-4 ${layout === 'stacked' ? 'grid-cols-1' : 'md:grid-cols-2'}`}>{fields.map(({ name, options, area, blank, blankLabel, multiple, hint, ...rest }) => {
    const id = `field-${name}`;
    const props = { ...rest, id, name, multiple, size: multiple ? Math.min(Math.max(options?.length ?? 4, 4), 8) : undefined, className: `input mt-1.5 ${multiple ? 'h-auto py-2' : ''}`, value: values[name],
      onChange: (e) => set({ ...values, [name]: multiple ? [...e.target.selectedOptions].map((o) => o.value) : e.target.value }) };
    return <label key={name} htmlFor={id} className="flex min-w-0 flex-col text-sm font-medium capitalize text-slate-300">
      <span>{name.replace(/([A-Z])/g, ' $1')}</span>
      {options ? <select {...props}>{blank && <option value="">{blankLabel ?? '—'}</option>}{options.map((o) => <option key={o.value ?? o} value={o.value ?? o}>{o.label ?? label(o)}</option>)}</select>
        : area ? <textarea {...props} /> : <input {...props} />}
      {hint && <span className="mt-1 text-xs font-normal normal-case text-slate-500">{hint}</span>}
    </label>;
  })}<div className={`flex justify-end border-t border-slate-800 pt-4 ${layout === 'stacked' ? '' : 'md:col-span-2'}`}>
    <button className="btn w-full sm:w-auto" disabled={busy}>{busy ? 'Saving…' : submit}</button>
  </div></form>;
}
