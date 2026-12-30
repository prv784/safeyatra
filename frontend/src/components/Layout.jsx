import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { BarChart3, Bot, Camera, ClipboardList, FilePlus2, KeyRound, LayoutDashboard, LogOut, Map, Menu, ShieldAlert, ShieldCheck, Siren, User, Users, UsersRound, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { SOSProvider, useSOS } from '../context/SOSContext.jsx';
import NotificationBell from './NotificationBell.jsx';

const TOURIST_NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/report', label: 'Report incident', icon: FilePlus2 },
  { to: '/incidents', label: 'My incidents', icon: ClipboardList },
  { to: '/map', label: 'Safety map', icon: Map },
  { to: '/assistant', label: 'Safety assistant', icon: Bot },
  { to: '/profile', label: 'My profile', icon: User },
];

const ADMIN_NAV = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/incidents', label: 'Incidents', icon: ClipboardList },
  { to: '/admin/sos', label: 'SOS alerts', icon: Siren },
  { to: '/admin/map', label: 'Live map', icon: Map },
  { to: '/admin/surveillance', label: 'Crowd detection', icon: Camera },
  { to: '/admin/teams', label: 'Response teams', icon: UsersRound },
  { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/change-password', label: 'Change password', icon: KeyRound },
];

function TopSOSButton() {
  const { active, sending, sendSOS } = useSOS();
  return (
    <button onClick={sendSOS} disabled={sending || Boolean(active)} className="flex items-center gap-1.5 rounded-md bg-red-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-70">
      <ShieldAlert className="h-4 w-4" />
      {active ? 'SOS active' : sending ? 'Sending...' : 'SOS'}
    </button>
  );
}

function Shell({ nav, isTourist }) {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const signOut = () => {
    logout();
    navigate(isTourist ? '/' : '/admin/login');
  };

  const sidebar = (
    <nav className="flex h-full flex-col bg-navy-800 text-navy-100">
      <Link to="/" onClick={() => setOpen(false)} className="flex items-center gap-2.5 px-5 py-4 hover:opacity-90">
        <span className="flex h-8 w-8 items-center justify-center rounded-md bg-white/10">
          <ShieldCheck className="h-5 w-5 text-leaf-200" />
        </span>
        <div className="leading-tight">
          <p className="font-semibold text-white">SafeYatra</p>
          <p className="text-xs text-navy-300">{isTourist ? 'Tourist' : 'Administrator'}</p>
        </div>
      </Link>
      <ul className="flex-1 space-y-0.5 px-3 py-2">
        {nav.map(({ to, label, icon: Icon, end }) => (
          <li key={to}>
            <NavLink to={to} end={end} onClick={() => setOpen(false)} className={({ isActive }) => `flex items-center gap-3 rounded-md px-3 py-2 text-sm ${isActive ? 'bg-white/10 font-medium text-white' : 'text-navy-200 hover:bg-white/5 hover:text-white'}`}>
              <Icon className="h-[18px] w-[18px]" /> {label}
            </NavLink>
          </li>
        ))}
      </ul>
      <p className="px-5 py-4 text-xs text-navy-300">Explore freely, travel safely.</p>
    </nav>
  );

  return (
    <div className="min-h-screen lg:flex">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 lg:block">{sidebar}</aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-64">{sidebar}</aside>
          <button onClick={() => setOpen(false)} className="absolute right-3 top-3 rounded-md bg-white p-1.5" aria-label="Close menu">
            <X className="h-5 w-5" />
          </button>
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center gap-2 border-b border-slate-200 bg-white px-4 py-2.5">
          <button onClick={() => setOpen(true)} className="rounded-md p-2 text-slate-600 hover:bg-slate-100 lg:hidden" aria-label="Open menu">
            <Menu className="h-5 w-5" />
          </button>
          <div className="flex-1" />
          {isTourist && <TopSOSButton />}
          <NotificationBell />
          <div className="ml-1 hidden text-right leading-tight sm:block">
            <p className="text-sm font-medium text-slate-800">{user.name}</p>
            <p className="text-xs text-slate-500">{user.email}</p>
          </div>
          <button onClick={signOut} className="rounded-md p-2 text-slate-600 hover:bg-slate-100" aria-label="Log out" title="Log out">
            <LogOut className="h-5 w-5" />
          </button>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default function Layout({ role }) {
  const isTourist = role === 'tourist';
  const shell = <Shell nav={isTourist ? TOURIST_NAV : ADMIN_NAV} isTourist={isTourist} />;
  return isTourist ? <SOSProvider>{shell}</SOSProvider> : shell;
}
