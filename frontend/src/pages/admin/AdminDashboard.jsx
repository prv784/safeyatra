import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Camera, CheckCircle2, ClipboardList, Clock, Siren, Users } from 'lucide-react';
import api, { errorMessage } from '../../api/client.js';
import { useLive } from '../../context/NotificationContext.jsx';
import { EmptyState, ErrorMessage, PageHeader, Spinner, StatCard } from '../../components/ui.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { CATEGORIES, timeAgo } from '../../utils/format.js';

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [incidents, setIncidents] = useState(null);
  const [sos, setSos] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    Promise.all([api.get('/admin/stats'), api.get('/incidents?limit=6'), api.get('/sos?status=open&limit=5')])
      .then(([s, i, o]) => { setStats(s.data); setIncidents(i.data.items); setSos(o.data.items); setError(''); })
      .catch((e) => setError(errorMessage(e)));
  }, []);
  useEffect(load, [load]);
  useLive(['incident:new', 'incident:updated', 'sos:new', 'sos:updated', 'crowd:new', 'crowd:updated'], load);

  return (
    <>
      <PageHeader title="Dashboard" text="What needs attention right now." />
      <div className="mb-4"><ErrorMessage message={error} onRetry={load} /></div>
      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard label="Registered tourists" value={stats?.tourists} icon={Users} onClick={() => navigate('/admin/users')} />
        <StatCard label="Total incidents" value={stats?.incidents} icon={ClipboardList} onClick={() => navigate('/admin/incidents')} />
        <StatCard label="Pending incidents" value={stats?.pending} icon={Clock} tone="amber" onClick={() => navigate('/admin/incidents?status=Pending')} />
        <StatCard label="Resolved incidents" value={stats?.resolved} icon={CheckCircle2} tone="green" onClick={() => navigate('/admin/incidents?status=Resolved')} />
        <StatCard label="Active SOS alerts" value={stats?.activeSOS} icon={Siren} tone="red" onClick={() => navigate('/admin/sos')} />
        <StatCard label="AI alerts to review" value={stats?.aiAlerts} icon={Camera} tone="amber" onClick={() => navigate('/admin/surveillance')} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card">
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
            <h2 className="font-semibold">Open SOS alerts</h2>
            <Link to="/admin/sos" className="text-sm font-medium text-navy-600 hover:underline">Manage</Link>
          </div>
          {!sos ? <Spinner /> : sos.length === 0 ? <EmptyState title="No open SOS alerts" text="New alerts appear here the moment they are sent." /> : (
            <ul className="divide-y divide-slate-100">
              {sos.map((s) => (
                <li key={s._id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <span><span className="block text-sm font-medium">{s.tourist?.name}</span><span className="text-xs text-slate-500">{s.tourist?.phone} · {timeAgo(s.createdAt)}</span></span>
                  <StatusBadge status={s.status} />
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="card">
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
            <h2 className="font-semibold">Latest incidents</h2>
            <Link to="/admin/incidents" className="text-sm font-medium text-navy-600 hover:underline">View all</Link>
          </div>
          {!incidents ? <Spinner /> : incidents.length === 0 ? <EmptyState title="No incidents yet" /> : (
            <ul className="divide-y divide-slate-100">
              {incidents.map((i) => (
                <li key={i._id}>
                  <Link to={`/admin/incidents?open=${i._id}`} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50">
                    <span className="min-w-0"><span className="block text-sm font-medium">{CATEGORIES[i.category]}</span><span className="block truncate text-xs text-slate-500">{i.tourist?.name} · {timeAgo(i.createdAt)}</span></span>
                    <StatusBadge status={i.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
