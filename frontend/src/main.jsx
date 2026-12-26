import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, NavLink, Route, Routes } from 'react-router-dom';
import { Activity, AlertTriangle, FolderGit2, Gauge, Lightbulb, Rocket, User, Users as UsersIcon } from 'lucide-react';
import { Detail, List } from './pages';
import { Activities, Dashboard, Insights, Login, Profile, Users } from './views';
import { Auth, Toast } from './ui';
import './index.css';

const NAV = [['/', 'Dashboard', Gauge], ['/projects', 'Projects', FolderGit2], ['/deployments', 'Deployments', Rocket], ['/incidents', 'Incidents', AlertTriangle],
  ['/insights', 'Insights', Lightbulb], ['/activity', 'Activity', Activity, true], ['/users', 'Users', UsersIcon, true], ['/profile', 'Profile', User]];

function App() {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('user') || 'null'));
  const [toast, setToast] = useState();
  const notify = (text, error) => { setToast({ text, error }); setTimeout(() => setToast(), 3500); };
  const signIn = ({ token, user }) => { localStorage.setItem('token', token); localStorage.setItem('user', JSON.stringify(user)); setUser(user); };
  const signOut = () => { localStorage.clear(); setUser(null); };
  const admin = user?.role === 'admin';
  return <Auth.Provider value={{ user, signIn }}><Toast.Provider value={notify}><BrowserRouter>
    {toast && <div role="status" className={`fixed right-4 top-4 z-10 rounded-lg p-3 text-white ${toast.error ? 'bg-red-700' : 'bg-emerald-700'}`}>{toast.text}</div>}
    {!user ? <Routes><Route path="/login" element={<Login />} /><Route path="/register" element={<Login register />} /><Route path="*" element={<Navigate to="/login" replace />} /></Routes>
      : <div className="min-h-screen md:flex">
        <nav className="border-b border-slate-800 bg-slate-900/95 p-3 md:sticky md:top-0 md:flex md:h-screen md:w-60 md:shrink-0 md:flex-col md:border-b-0 md:border-r md:p-5">
          <div className="mb-3 flex items-center justify-between md:mb-8">
            <b className="px-2 text-lg font-bold tracking-tight text-sky-400">DeployDesk</b>
            <span className="hidden rounded-full border border-slate-700 px-2.5 py-1 text-xs capitalize text-slate-400 md:block">{user.role}</span>
          </div>
          <div className="flex gap-1 overflow-x-auto md:flex-col">
            {NAV.filter((n) => admin || !n[3]).map(([to, text, Icon]) => <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => `flex shrink-0 items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${isActive ? 'bg-sky-500/15 text-sky-300' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-100'}`}><Icon size={17} />{text}</NavLink>)}
          </div>
          <div className="mt-4 flex items-center justify-between border-t border-slate-800 pt-4 md:mt-auto">
            <div className="min-w-0 px-2">
              <p className="truncate text-sm font-medium text-slate-200">{user.name}</p>
              <p className="truncate text-xs text-slate-500">{user.email}</p>
            </div>
            <button className="btn-secondary min-h-9 px-3 text-xs" onClick={signOut}>Log out</button>
          </div>
        </nav>
        <main className="min-w-0 flex-1 p-4 md:p-8"><div className="mx-auto w-full max-w-7xl"><Routes>
          <Route path="/" element={<Dashboard />} />
          {['projects', 'deployments', 'incidents'].map((t) => [<Route key={t} path={`/${t}`} element={<List key={t} type={t} />} />, <Route key={t + 'd'} path={`/${t}/:id`} element={<Detail key={t} type={t} />} />])}
          <Route path="/insights" element={<Insights />} />
          {admin && <><Route path="/activity" element={<Activities />} /><Route path="/users" element={<Users />} /></>}
          <Route path="/profile" element={<Profile />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes></div></main>
      </div>}
  </BrowserRouter></Toast.Provider></Auth.Provider>;
}
createRoot(document.getElementById('root')).render(<App />);
