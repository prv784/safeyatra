import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Activity, ClipboardList, FilePlus2, Phone, ShieldAlert } from 'lucide-react';
import api, { errorMessage } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useSOS } from '../../context/SOSContext.jsx';
import { useLive } from '../../context/NotificationContext.jsx';
import { EmptyState, ErrorMessage, PageHeader, Spinner, StatCard } from '../../components/ui.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { CATEGORIES, EMERGENCY_NUMBERS, formatDateTime, timeAgo } from '../../utils/format.js';

export default function Dashboard() {
  const { user } = useAuth();
  const { active, sending, sendSOS, requestCancel } = useSOS();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    api.get('/incidents/mine?limit=5').then(({ data: d }) => { setData(d); setError(''); }).catch((e) => setError(errorMessage(e)));
  }, []);
  useEffect(load, [load]);
  useLive(['incident:updated'], load);

  return (
    <>
      <PageHeader title={`Welcome, ${user.name.split(' ')[0]}`} text="Everything you need while you travel, in one place." />

      <section className={`mb-6 rounded-lg border p-5 ${active ? 'border-red-200 bg-red-50' : 'border-slate-200 bg-white'}`}>
        {active ? (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="flex items-center gap-2 font-semibold text-red-700"><ShieldAlert className="h-5 w-5" /> Your SOS is {active.status === 'Acknowledged' ? 'being handled' : 'active'}</p>
              <p className="mt-1 text-sm text-red-700/80">
                Sent {timeAgo(active.createdAt)}. {active.status === 'Acknowledged' ? 'An administrator has seen it and is arranging help.' : 'Administrators have been alerted.'}
                {!active.location?.lat && ' Your location was not shared, so keep your phone nearby.'}
              </p>
              {active.assignedTeam && <p className="mt-1 text-sm text-red-700/80">Team on the way: {active.assignedTeam.name} ({active.assignedTeam.phone})</p>}
            </div>
            <button className="btn-outline border-red-300 text-red-700 hover:bg-red-100" onClick={requestCancel}>Cancel SOS</button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-semibold">Need urgent help?</h2>
              <p className="mt-1 max-w-lg text-sm text-slate-500">The SOS button sends your GPS location to our response team. Your browser will ask for permission the first time. Press it by mistake? You can cancel right after.</p>
            </div>
            <button onClick={sendSOS} disabled={sending} className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-red-600 text-lg font-bold text-white shadow ring-4 ring-red-100 hover:bg-red-700 disabled:opacity-70" aria-label="Send SOS emergency alert">
              {sending ? '...' : 'SOS'}
            </button>
          </div>
        )}
      </section>

      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <StatCard label="Incidents reported" value={data?.total} icon={ClipboardList} onClick={() => navigate('/incidents')} />
        <StatCard label="Still active" value={data?.active} icon={Activity} tone="amber" onClick={() => navigate('/incidents')} />
        <Link to="/report" className="card flex items-center gap-3 p-4 hover:border-navy-200">
          <span className="flex h-10 w-10 items-center justify-center rounded-md bg-leaf-50 text-leaf-700"><FilePlus2 className="h-5 w-5" /></span>
          <span><span className="block font-medium">Report an incident</span><span className="text-sm text-slate-500">Theft, accident, unsafe place...</span></span>
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="card lg:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
            <h2 className="font-semibold">Recent incidents</h2>
            <Link to="/incidents" className="text-sm font-medium text-navy-600 hover:underline">View all</Link>
          </div>
          {error ? <div className="p-4"><ErrorMessage message={error} onRetry={load} /></div> : !data ? <Spinner /> : data.items.length === 0 ? (
            <EmptyState title="No incidents yet" text="When you report something, you can follow its progress here." action={<Link to="/report" className="btn-primary">Report an incident</Link>} />
          ) : (
            <ul className="divide-y divide-slate-100">
              {data.items.map((i) => (
                <li key={i._id}>
                  <Link to={`/incidents?open=${i._id}`} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50">
                    <span className="min-w-0">
                      <span className="block text-sm font-medium">{CATEGORIES[i.category]}</span>
                      <span className="block truncate text-sm text-slate-500">{i.description}</span>
                      <span className="text-xs text-slate-400">{formatDateTime(i.createdAt)}</span>
                    </span>
                    <StatusBadge status={i.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card h-fit">
          <h2 className="border-b border-slate-200 px-4 py-3 font-semibold">Emergency numbers</h2>
          <ul className="divide-y divide-slate-100">
            {EMERGENCY_NUMBERS.map((n) => (
              <li key={n.number}>
                <a href={`tel:${n.number}`} className="flex items-center justify-between px-4 py-2.5 text-sm hover:bg-slate-50">
                  <span>{n.name}</span>
                  <span className="flex items-center gap-1.5 font-semibold text-navy-700"><Phone className="h-3.5 w-3.5" /> {n.number}</span>
                </a>
              </li>
            ))}
          </ul>
          {user.emergencyContact?.phone && (
            <a href={`tel:${user.emergencyContact.phone}`} className="block border-t border-slate-200 px-4 py-3 text-sm hover:bg-slate-50">
              <span className="text-slate-500">Your contact: </span>{user.emergencyContact.name || 'Emergency contact'} <span className="font-semibold text-navy-700">{user.emergencyContact.phone}</span>
            </a>
          )}
        </section>
      </div>
    </>
  );
}
