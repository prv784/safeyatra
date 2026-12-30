import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { MapPin, Phone } from 'lucide-react';
import api, { errorMessage } from '../../api/client.js';
import { useLive } from '../../context/NotificationContext.jsx';
import { EmptyState, ErrorMessage, PageHeader, Pagination, Spinner } from '../../components/ui.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { formatDateTime, osmLink, timeAgo } from '../../utils/format.js';

const TABS = [['open', 'Open'], ['Resolved', 'Resolved'], ['Cancelled', 'Cancelled'], ['', 'All']];

export default function SosAlerts() {
  const [tab, setTab] = useState('open');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [teams, setTeams] = useState([]);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(() => {
    api.get('/sos', { params: { status: tab || undefined, page, limit: 10 } }).then(({ data: d }) => { setData(d); setError(''); }).catch((e) => setError(errorMessage(e)));
  }, [tab, page]);
  useEffect(load, [load]);
  useEffect(() => { api.get('/teams').then(({ data: d }) => setTeams(d.items)).catch(() => {}); }, []);
  useLive(['sos:new', 'sos:updated'], load);

  const update = async (alert, body, message) => {
    setBusyId(alert._id);
    try {
      await api.patch(`/sos/${alert._id}`, body);
      toast.success(message);
      load();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <PageHeader title="SOS alerts" text="Emergency alerts sent by tourists. Acknowledge first so they know help is coming." />
      <div className="mb-3 flex gap-1.5">
        {TABS.map(([value, label]) => <button key={label} onClick={() => { setTab(value); setPage(1); }} className={`rounded-full border px-3 py-1 text-sm ${tab === value ? 'border-navy-700 bg-navy-700 text-white' : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50'}`}>{label}</button>)}
      </div>
      {error ? <ErrorMessage message={error} onRetry={load} /> : !data ? <Spinner /> : data.items.length === 0 ? (
        <div className="card"><EmptyState title={tab === 'open' ? 'No open SOS alerts' : 'Nothing here'} text="New alerts show up instantly, with a notification and a sound-free badge in the top bar." /></div>
      ) : (
        <div className="space-y-3">
          {data.items.map((a) => {
            const isOpen = ['Active', 'Acknowledged'].includes(a.status);
            return (
              <article key={a._id} className={`card p-4 ${a.status === 'Active' ? 'border-red-200' : ''}`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">{a.tourist?.name}</p>
                    <p className="mt-0.5 text-sm text-slate-600"><a href={`tel:${a.tourist?.phone}`} className="inline-flex items-center gap-1 text-navy-600 hover:underline"><Phone className="h-3.5 w-3.5" />{a.tourist?.phone}</a>{a.tourist?.emergencyContact?.phone && <span className="text-slate-500"> · Contact: {a.tourist.emergencyContact.name} {a.tourist.emergencyContact.phone}</span>}</p>
                    <p className="mt-1 text-sm text-slate-500">Sent {timeAgo(a.createdAt)} ({formatDateTime(a.createdAt)})</p>
                    {a.location?.lat !== undefined ? (
                      <a href={osmLink(a.location.lat, a.location.lng)} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-sm text-navy-600 hover:underline"><MapPin className="h-3.5 w-3.5" />{a.location.lat.toFixed(5)}, {a.location.lng.toFixed(5)}{a.location.accuracy ? ` (within ${Math.round(a.location.accuracy)} m)` : ''}</a>
                    ) : <p className="mt-1 text-sm text-amber-700">Location was not shared. Call the tourist.</p>}
                    {a.message && <p className="mt-1 text-sm">"{a.message}"</p>}
                  </div>
                  <StatusBadge status={a.status} />
                </div>
                {isOpen && (
                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                    <select className="input w-auto" value={a.assignedTeam?._id || ''} disabled={busyId === a._id} onChange={(e) => update(a, { assignedTeam: e.target.value }, 'Team updated.')} aria-label="Response team">
                      <option value="">No team assigned</option>
                      {teams.map((t) => <option key={t._id} value={t._id}>{t.name}</option>)}
                    </select>
                    {a.status === 'Active' && <button className="btn-primary" disabled={busyId === a._id} onClick={() => update(a, { status: 'Acknowledged' }, 'Acknowledged. The tourist was told help is coming.')}>Acknowledge</button>}
                    <button className="btn-green" disabled={busyId === a._id} onClick={() => update(a, { status: 'Resolved' }, 'SOS marked as resolved.')}>Mark resolved</button>
                  </div>
                )}
                {!isOpen && a.assignedTeam && <p className="mt-3 border-t border-slate-100 pt-3 text-sm text-slate-500">Handled by {a.assignedTeam.name}</p>}
              </article>
            );
          })}
          <div className="card"><Pagination page={data.page} pages={data.pages} onChange={setPage} /></div>
        </div>
      )}
    </>
  );
}
