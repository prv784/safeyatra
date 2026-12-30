import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { MapPin, Search } from 'lucide-react';
import api, { errorMessage } from '../../api/client.js';
import { useLive } from '../../context/NotificationContext.jsx';
import { EmptyState, ErrorMessage, Field, PageHeader, Pagination, Spinner } from '../../components/ui.jsx';
import Modal from '../../components/Modal.jsx';
import StatusBadge, { StatusTracker } from '../../components/StatusBadge.jsx';
import AuthImage from '../../components/AuthImage.jsx';
import { CATEGORIES, INCIDENT_STATUSES, formatDateTime, osmLink } from '../../utils/format.js';

function IncidentModal({ id, onClose, onChanged }) {
  const [incident, setIncident] = useState(null);
  const [teams, setTeams] = useState([]);
  const [form, setForm] = useState({ status: '', team: '', note: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const apply = (inc) => { setIncident(inc); setForm({ status: inc.status, team: inc.assignedTeam?._id || '', note: '' }); };
  useEffect(() => {
    api.get(`/incidents/${id}`).then(({ data }) => apply(data.incident)).catch((e) => setError(errorMessage(e)));
    api.get('/teams').then(({ data }) => setTeams(data.items)).catch(() => {});
  }, [id]);

  const save = async () => {
    setError('');
    setBusy(true);
    try {
      const body = { note: form.note };
      if (form.status !== incident.status) body.status = form.status;
      if (form.team !== (incident.assignedTeam?._id || '')) body.assignedTeam = form.team;
      const { data } = await api.patch(`/incidents/${id}`, body);
      apply(data.incident);
      onChanged();
      toast.success('Incident updated. The tourist has been notified.');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const t = incident?.tourist;
  return (
    <Modal title="Incident details" onClose={onClose} wide footer={incident && (<><button className="btn-outline" onClick={onClose}>Close</button><button className="btn-primary" onClick={save} disabled={busy}>{busy ? 'Saving...' : 'Save changes'}</button></>)}>
      {!incident ? (error ? <ErrorMessage message={error} /> : <Spinner />) : (
        <div className="space-y-5">
          <StatusTracker status={incident.status} history={incident.statusHistory} />
          <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
            <div><dt className="text-slate-500">Category</dt><dd className="font-medium">{CATEGORIES[incident.category]}</dd></div>
            <div><dt className="text-slate-500">Happened</dt><dd className="font-medium">{formatDateTime(incident.incidentTime)}</dd></div>
            <div><dt className="text-slate-500">Tourist</dt><dd className="font-medium">{t?.name}</dd><dd className="text-slate-500">{t?.email}</dd></div>
            <div><dt className="text-slate-500">Phone</dt><dd className="font-medium"><a href={`tel:${t?.phone}`} className="text-navy-600 hover:underline">{t?.phone}</a></dd>{t?.emergencyContact?.phone && <dd className="text-slate-500">Emergency contact: {t.emergencyContact.name} {t.emergencyContact.phone}</dd>}</div>
            <div className="sm:col-span-2"><dt className="text-slate-500">Description</dt><dd className="whitespace-pre-line">{incident.description}</dd></div>
            <div className="sm:col-span-2"><dt className="text-slate-500">Location</dt><dd>{incident.location?.address}{incident.location?.lat !== undefined && <a className="ml-1 inline-flex items-center gap-1 text-navy-600 hover:underline" href={osmLink(incident.location.lat, incident.location.lng)} target="_blank" rel="noreferrer"><MapPin className="h-3.5 w-3.5" />{incident.location.lat.toFixed(5)}, {incident.location.lng.toFixed(5)}</a>}{!incident.location?.address && incident.location?.lat === undefined && 'Not provided'}</dd></div>
          </dl>
          {incident.image && <AuthImage url={`/incidents/${incident._id}/image`} alt="Attached to this report" className="max-h-64 rounded-md border border-slate-200" />}

          <div className="grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
            <Field label="Status">
              <select className="input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                {INCIDENT_STATUSES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </Field>
            <Field label="Response team">
              <select className="input" value={form.team} onChange={(e) => setForm({ ...form, team: e.target.value })}>
                <option value="">Not assigned</option>
                {teams.map((tm) => <option key={tm._id} value={tm._id}>{tm.name}{tm.isAvailable ? '' : ' (unavailable)'}</option>)}
              </select>
            </Field>
            <div className="sm:col-span-2">
              <Field label="Add a note" hint="Notes are internal. Tourists cannot see them."><textarea className="input min-h-20" maxLength={500} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /></Field>
            </div>
          </div>
          <ErrorMessage message={error} />
          {incident.adminNotes?.length > 0 && (
            <div>
              <h3 className="mb-2 text-sm font-semibold">Notes</h3>
              <ul className="space-y-2">
                {incident.adminNotes.slice().reverse().map((n, i) => (
                  <li key={i} className="rounded-md bg-slate-50 px-3 py-2 text-sm"><p>{n.text}</p><p className="mt-0.5 text-xs text-slate-500">{n.by?.name || 'Admin'} · {formatDateTime(n.at)}</p></li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}

export default function Incidents() {
  const [params, setParams] = useSearchParams();
  const [filters, setFilters] = useState({ q: '', category: '', status: params.get('status') || '', from: '', to: '' });
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    const query = Object.fromEntries(Object.entries({ ...filters, page, limit: 10 }).filter(([, v]) => v !== ''));
    api.get('/incidents', { params: query }).then(({ data: d }) => { setData(d); setError(''); }).catch((e) => setError(errorMessage(e)));
  }, [filters, page]);

  // wait half a second after typing so we don't search on every keystroke
  useEffect(() => { const timer = setTimeout(load, 350); return () => clearTimeout(timer); }, [load]);
  useLive(['incident:new', 'incident:updated'], load);

  const setFilter = (key) => (e) => { setPage(1); setFilters({ ...filters, [key]: e.target.value }); };
  const openId = params.get('open');
  const close = () => { params.delete('open'); setParams(params, { replace: true }); };

  return (
    <>
      <PageHeader title="Incidents" text="Review reports, assign a response team and keep tourists updated." />
      <div className="card mb-4 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input className="input pl-9" placeholder="Search description, address or tourist" value={filters.q} onChange={setFilter('q')} />
        </div>
        <select className="input" value={filters.category} onChange={setFilter('category')} aria-label="Category">
          <option value="">All categories</option>
          {Object.entries(CATEGORIES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <select className="input" value={filters.status} onChange={setFilter('status')} aria-label="Status">
          <option value="">All statuses</option>
          {INCIDENT_STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <div className="flex gap-2">
          <input className="input" type="date" value={filters.from} onChange={setFilter('from')} aria-label="From date" />
          <input className="input" type="date" value={filters.to} onChange={setFilter('to')} aria-label="To date" />
        </div>
      </div>

      <div className="card overflow-hidden">
        {error ? <div className="p-4"><ErrorMessage message={error} onRetry={load} /></div> : !data ? <Spinner /> : data.items.length === 0 ? (
          <EmptyState title="No incidents match" text="Try clearing a filter or searching for something else." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px]">
              <thead className="bg-slate-50"><tr><th className="th">Category</th><th className="th">Tourist</th><th className="th">Description</th><th className="th">Reported</th><th className="th">Team</th><th className="th">Status</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {data.items.map((i) => (
                  <tr key={i._id} onClick={() => setParams({ open: i._id })} className="cursor-pointer hover:bg-slate-50">
                    <td className="td whitespace-nowrap font-medium">{CATEGORIES[i.category]}</td>
                    <td className="td whitespace-nowrap">{i.tourist?.name}</td>
                    <td className="td max-w-[240px] truncate">{i.description}</td>
                    <td className="td whitespace-nowrap">{formatDateTime(i.createdAt)}</td>
                    <td className="td whitespace-nowrap">{i.assignedTeam?.name || <span className="text-slate-400">None</span>}</td>
                    <td className="td"><StatusBadge status={i.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {data && <Pagination page={data.page} pages={data.pages} onChange={setPage} />}
      </div>
      {openId && <IncidentModal id={openId} onClose={close} onChanged={load} />}
    </>
  );
}
