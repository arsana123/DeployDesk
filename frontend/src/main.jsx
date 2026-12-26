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
        <nav className="flex gap-1 overflow-x-auto border-slate-800 bg-slate-900 p-3 md:w-52 md:flex-col md:border-r">
          <b className="p-2 text-sky-400">DeployDesk</b>
          {NAV.filter((n) => admin || !n[3]).map(([to, text, Icon]) => <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => `flex items-center gap-2 rounded-lg p-2 text-sm ${isActive ? 'bg-sky-600 text-white' : ''}`}><Icon size={16} />{text}</NavLink>)}
          <button className="p-2 text-left text-sm text-slate-400" onClick={signOut}>Log out</button>
        </nav>
        <main className="min-w-0 flex-1 p-4 md:p-6"><Routes>
          <Route path="/" element={<Dashboard />} />
          {['projects', 'deployments', 'incidents'].map((t) => [<Route key={t} path={`/${t}`} element={<List key={t} type={t} />} />, <Route key={t + 'd'} path={`/${t}/:id`} element={<Detail key={t} type={t} />} />])}
          <Route path="/insights" element={<Insights />} />
          {admin && <><Route path="/activity" element={<Activities />} /><Route path="/users" element={<Users />} /></>}
          <Route path="/profile" element={<Profile />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes></main>
      </div>}
  </BrowserRouter></Toast.Provider></Auth.Provider>;
}
createRoot(document.getElementById('root')).render(<App />);
