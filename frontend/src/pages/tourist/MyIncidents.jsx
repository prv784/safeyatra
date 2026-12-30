import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import api, { errorMessage } from '../../api/client.js';
import { useLive } from '../../context/NotificationContext.jsx';
import { EmptyState, ErrorMessage, PageHeader, Spinner } from '../../components/ui.jsx';
import Modal from '../../components/Modal.jsx';
import StatusBadge, { StatusTracker } from '../../components/StatusBadge.jsx';
import AuthImage from '../../components/AuthImage.jsx';
import { CATEGORIES, INCIDENT_STATUSES, formatDateTime, osmLink } from '../../utils/format.js';

function Detail({ id, onClose }) {
  const [incident, setIncident] = useState(null);
  const [error, setError] = useState('');
  const load = useCallback(() => {
    api.get(`/incidents/${id}`).then(({ data }) => setIncident(data.incident)).catch((e) => setError(errorMessage(e)));
  }, [id]);
  useEffect(load, [load]);
  useLive(['incident:updated'], load);

  return (
    <Modal title="Incident details" onClose={onClose} wide>
      {error ? <ErrorMessage message={error} /> : !incident ? <Spinner /> : (
        <div className="space-y-5">
          <StatusTracker status={incident.status} history={incident.statusHistory} />
          <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
            <div><dt className="text-slate-500">Category</dt><dd className="font-medium">{CATEGORIES[incident.category]}</dd></div>
            <div><dt className="text-slate-500">Happened</dt><dd className="font-medium">{formatDateTime(incident.incidentTime)}</dd></div>
            <div><dt className="text-slate-500">Reported</dt><dd className="font-medium">{formatDateTime(incident.createdAt)}</dd></div>
            <div><dt className="text-slate-500">Response team</dt><dd className="font-medium">{incident.assignedTeam ? `${incident.assignedTeam.name} (${incident.assignedTeam.phone})` : 'Not assigned yet'}</dd></div>
            <div className="sm:col-span-2"><dt className="text-slate-500">Description</dt><dd className="whitespace-pre-line">{incident.description}</dd></div>
            <div className="sm:col-span-2">
              <dt className="text-slate-500">Location</dt>
              <dd>
                {incident.location?.address}
                {incident.location?.lat !== undefined && <a className="ml-1 inline-flex items-center gap-1 text-navy-600 hover:underline" href={osmLink(incident.location.lat, incident.location.lng)} target="_blank" rel="noreferrer"><MapPin className="h-3.5 w-3.5" />{incident.location.lat.toFixed(4)}, {incident.location.lng.toFixed(4)}</a>}
              </dd>
            </div>
          </dl>
          {incident.image && <AuthImage url={`/incidents/${incident._id}/image`} alt="Attached to this report" className="max-h-72 rounded-md border border-slate-200" />}
        </div>
      )}
    </Modal>
  );
}

export default function MyIncidents() {
  const [params, setParams] = useSearchParams();
  const [status, setStatus] = useState('');
  const [data, setData] = useState(null);
  const [sos, setSos] = useState([]);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    api.get('/incidents/mine', { params: { status: status || undefined } }).then(({ data: d }) => { setData(d); setError(''); }).catch((e) => setError(errorMessage(e)));
    api.get('/sos/mine').then(({ data: d }) => setSos(d.items)).catch(() => {});
  }, [status]);
  useEffect(load, [load]);
  useLive(['incident:updated', 'sos:updated'], load);

  const openId = params.get('open');
  const closeDetail = () => { params.delete('open'); setParams(params, { replace: true }); };

  return (
    <>
      <PageHeader
        title="My incidents"
        text="Follow each report from Pending to Resolved."
        actions={<Link to="/report" className="btn-primary">Report an incident</Link>}
      />
      <div className="mb-3 flex flex-wrap gap-1.5">
        {['', ...INCIDENT_STATUSES].map((s) => (
          <button key={s || 'all'} onClick={() => setStatus(s)} className={`rounded-full border px-3 py-1 text-sm ${status === s ? 'border-navy-700 bg-navy-700 text-white' : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50'}`}>{s || 'All'}</button>
        ))}
      </div>

      <div className="card overflow-hidden">
        {error ? <div className="p-4"><ErrorMessage message={error} onRetry={load} /></div> : !data ? <Spinner /> : data.items.length === 0 ? (
          <EmptyState title={status ? `No ${status.toLowerCase()} incidents` : 'No incidents yet'} text="Reports you submit will show up here." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px]">
              <thead className="bg-slate-50"><tr><th className="th">Category</th><th className="th">Description</th><th className="th">Reported</th><th className="th">Status</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {data.items.map((i) => (
                  <tr key={i._id} onClick={() => setParams({ open: i._id })} className="cursor-pointer hover:bg-slate-50">
                    <td className="td whitespace-nowrap font-medium">{CATEGORIES[i.category]}</td>
                    <td className="td max-w-xs truncate">{i.description}</td>
                    <td className="td whitespace-nowrap">{formatDateTime(i.createdAt)}</td>
                    <td className="td"><StatusBadge status={i.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {sos.length > 0 && (
        <section className="card mt-6">
          <h2 className="border-b border-slate-200 px-4 py-3 font-semibold">Your SOS alerts</h2>
          <ul className="divide-y divide-slate-100">
            {sos.map((s) => (
              <li key={s._id} className="flex items-center justify-between px-4 py-3 text-sm">
                <span>{formatDateTime(s.createdAt)}{s.location?.lat === undefined && <span className="text-slate-400"> (no location shared)</span>}</span>
                <StatusBadge status={s.status} />
              </li>
            ))}
          </ul>
        </section>
      )}
      {openId && <Detail id={openId} onClose={closeDetail} />}
    </>
  );
}
