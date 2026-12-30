import { Link } from 'react-router-dom';
import { LockKeyhole, ShieldCheck } from 'lucide-react';

export default function AuthShell({ title, subtitle, children, footer, isAdmin = false }) {
  return (
    <div className="flex min-h-screen">
      <div className={`hidden w-5/12 flex-col justify-between p-10 text-navy-100 lg:flex ${isAdmin ? 'bg-navy-900' : 'bg-navy-800'}`}>
        <Link to="/" className="flex items-center gap-2.5 text-white hover:opacity-90">
          <ShieldCheck className="h-7 w-7 text-leaf-200" />
          <span className="text-lg font-semibold">SafeYatra</span>
          {isAdmin && (
            <span className="ml-1 rounded bg-white/10 px-2 py-0.5 text-xs font-medium text-navy-100">Admin</span>
          )}
        </Link>
        <div>
          <p className="max-w-sm text-2xl font-semibold leading-snug text-white">
            {isAdmin ? 'Control room & incident response.' : 'Explore freely, travel safely.'}
          </p>
          <p className="mt-3 max-w-sm text-sm text-navy-200">
            {isAdmin
              ? 'Monitor live SOS alerts, assign response teams, review crowd surveillance and coordinate tourist assistance.'
              : 'Report problems, call for help with one tap and stay in touch with the people who respond. All from your phone or laptop.'}
          </p>
        </div>
        <p className="text-xs text-navy-300">
          {isAdmin ? 'Authorized administrator access only.' : 'In an emergency, call 112 first.'}
        </p>
      </div>
      <div className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-sm">
          <Link to="/" className="mb-6 flex items-center gap-2 text-navy-800 lg:hidden">
            <ShieldCheck className="h-6 w-6" />
            <span className="font-semibold">SafeYatra</span>
            {isAdmin && (
              <span className="rounded bg-navy-100 px-2 py-0.5 text-xs font-medium text-navy-800">Admin</span>
            )}
          </Link>
          {isAdmin && (
            <div className="mb-3 inline-flex items-center gap-1.5 rounded-md bg-navy-50 px-2.5 py-1 text-xs font-medium text-navy-700">
              <LockKeyhole className="h-3.5 w-3.5" />
              Administrator portal
            </div>
          )}
          <h1 className="text-xl font-semibold">{title}</h1>
          <p className="mb-6 mt-1 text-sm text-slate-500">{subtitle}</p>
          {children}
          <div className="mt-6 text-center text-sm text-slate-500">{footer}</div>
        </div>
      </div>
    </div>
  );
}
