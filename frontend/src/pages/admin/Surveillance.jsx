import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Area, AreaChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AlertTriangle, Upload } from 'lucide-react';
import api, { errorMessage, mediaUrl } from '../../api/client.js';
import { useLive } from '../../context/NotificationContext.jsx';
import { EmptyState, ErrorMessage, Field, PageHeader, Pagination, Spinner } from '../../components/ui.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { formatDateTime, formatDuration } from '../../utils/format.js';

const REVIEW_LABEL = { pending: 'Needs review', confirmed: 'Confirmed', false_alarm: 'False alarm' };

export default function Surveillance() {
  const [file, setFile] = useState(null);
  const [threshold, setThreshold] = useState(() => Number(localStorage.getItem('crowdThreshold')) || 20);
  const [analysing, setAnalysing] = useState(false);
  const [error, setError] = useState('');
  const [log, setLog] = useState(null);
  const [token, setToken] = useState('');
  const [time, setTime] = useState(0);
  const [history, setHistory] = useState(null);
  const [page, setPage] = useState(1);

  const loadHistory = useCallback(() => {
    api.get('/surveillance/logs', { params: { page, limit: 6 } }).then(({ data }) => setHistory(data)).catch((e) => setError(errorMessage(e)));
  }, [page]);
  useEffect(loadHistory, [loadHistory]);
  useLive(['crowd:new', 'crowd:updated'], loadHistory);

  const show = async (id) => {
    try {
      const [{ data: l }, { data: t }] = await Promise.all([api.get(`/surveillance/logs/${id}`), api.get(`/surveillance/logs/${id}/media-token`)]);
      setLog(l.log);
      setToken(t.token);
      setTime(0);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const analyse = async (e) => {
    e.preventDefault();
    if (!file) return setError('Choose a video file first.');
    if (!Number.isInteger(threshold) || threshold < 1) return setError('The threshold must be a whole number, 1 or more.');
    setError('');
    setAnalysing(true);
    localStorage.setItem('crowdThreshold', threshold);
    const body = new FormData();
    body.append('video', file);
    body.append('threshold', threshold);
    try {
      const { data } = await api.post('/surveillance/analyze', body, { timeout: 0 });
      toast.success(data.log.status === 'Overcrowded' ? 'Analysis done. Possible overcrowding found.' : 'Analysis done. Crowd level looks normal.');
      setFile(null);
      e.target.reset();
      await show(data.log._id);
      loadHistory();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setAnalysing(false);
    }
  };

  const review = async (reviewStatus) => {
    try {
      const { data } = await api.patch(`/surveillance/logs/${log._id}/review`, { reviewStatus });
      setLog({ ...log, reviewStatus: data.log.reviewStatus });
      loadHistory();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  // The count that matches the moment the video is currently showing.
  const current = useMemo(() => {
    if (!log?.timeline?.length) return null;
    let found = log.timeline[0];
    for (const point of log.timeline) if (point.t <= time) found = point; else break;
    return found.count;
  }, [log, time]);

  const base = log && `/surveillance/logs/${log._id}/media`;
  const liveStatus = current === null ? null : current > log.threshold ? 'Overcrowded' : 'Normal';

  return (
    <>
      <PageHeader title="Crowd detection" text="Upload CCTV footage and the AI service counts the people in it." />

      <form onSubmit={analyse} className="card mb-6 grid gap-4 p-4 md:grid-cols-[1fr_180px_auto] md:items-end">
        <Field label="Video file" hint="MP4, MOV, AVI, MKV or WebM, up to 300 MB.">
          <input className="input file:mr-3 file:rounded file:border-0 file:bg-navy-50 file:px-3 file:py-1 file:text-sm file:font-medium file:text-navy-700" type="file" accept="video/*" onChange={(e) => setFile(e.target.files[0] || null)} disabled={analysing} />
        </Field>
        <Field label="Crowd threshold" hint="Alert above this many people.">
          <input className="input" type="number" min="1" max="10000" value={threshold} onChange={(e) => setThreshold(parseInt(e.target.value, 10) || 0)} disabled={analysing} />
        </Field>
        <button className="btn-primary" disabled={analysing}><Upload className="h-4 w-4" />{analysing ? 'Analysing...' : 'Analyse video'}</button>
        {analysing && <p className="text-sm text-slate-500 md:col-span-3">Counting people frame by frame. Long videos can take a few minutes, so keep this page open.</p>}
        <div className="md:col-span-3 empty:hidden"><ErrorMessage message={error} /></div>
      </form>

      {log && (
        <section className="mb-6">
          {log.status === 'Overcrowded' && (
            <div className="mb-3 flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-800">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <p>Possible overcrowding: up to <strong>{log.peakCount}</strong> people at {formatDuration(log.peakAtSec)} (limit {log.threshold}). This is an automated estimate, so please check the footage before acting.</p>
            </div>
          )}
          <div className="grid gap-4 lg:grid-cols-5">
            <div className="lg:col-span-3">
              <div className="card overflow-hidden">
                <video key={log._id} src={`${mediaUrl(`${base}/video`)}?token=${token}`} controls className="aspect-video w-full bg-slate-900" onTimeUpdate={(e) => setTime(e.target.currentTime)} onSeeked={(e) => setTime(e.target.currentTime)} />
                <p className="border-t border-slate-100 px-3 py-2 text-xs text-slate-500">{log.videoName}. If this format will not play in your browser, the results below are still valid.</p>
              </div>
              {log.snapshotFile && (
                <div className="card mt-4 overflow-hidden">
                  <p className="border-b border-slate-100 px-3 py-2 text-sm font-medium">Busiest moment ({formatDuration(log.peakAtSec)})</p>
                  <img src={`${mediaUrl(`${base}/snapshot`)}?token=${token}`} alt={`Detected people at the busiest moment, ${log.peakCount} in total`} className="w-full" />
                </div>
              )}
            </div>
            <div className="space-y-4 lg:col-span-2">
              <div className="card grid grid-cols-2 gap-px overflow-hidden bg-slate-200">
                {[
                  ['Current count', current, 'at video position'],
                  ['Total people detected (peak)', log.peakCount, `at ${formatDuration(log.peakAtSec)}`],
                  ['Average count', log.averageCount, `${log.framesAnalyzed} frames checked`],
                  ['Threshold', log.threshold, 'people'],
                ].map(([label, value, sub]) => (
                  <div key={label} className="bg-white p-3.5"><p className="text-xs text-slate-500">{label}</p><p className="text-2xl font-semibold">{value}</p><p className="text-xs text-slate-400">{sub}</p></div>
                ))}
              </div>
              <div className="card flex items-center justify-between p-3.5">
                <div><p className="text-xs text-slate-500">Crowd status right now</p><div className="mt-1"><StatusBadge status={liveStatus} /></div></div>
                <div className="text-right"><p className="text-xs text-slate-500">Whole video</p><div className="mt-1"><StatusBadge status={log.status} /></div></div>
              </div>
              <div className="card p-3.5">
                <p className="mb-2 text-sm font-medium">Admin review</p>
                <p className="mb-3 text-sm text-slate-500">Current: <strong>{REVIEW_LABEL[log.reviewStatus]}</strong>. Detection can miss people or count the wrong objects, so confirm what you see.</p>
                <div className="flex flex-wrap gap-2">
                  <button className="btn-outline btn-sm" onClick={() => review('confirmed')} disabled={log.reviewStatus === 'confirmed'}>Confirm crowd</button>
                  <button className="btn-outline btn-sm" onClick={() => review('false_alarm')} disabled={log.reviewStatus === 'false_alarm'}>Mark as false alarm</button>
                </div>
                <p className="mt-3 text-xs text-slate-400">Engine: {log.engine}</p>
              </div>
            </div>
          </div>
          <div className="card mt-4 p-4">
            <p className="mb-2 text-sm font-medium">People count over the video</p>
            <div className="h-56">
              <ResponsiveContainer>
                <AreaChart data={log.timeline} margin={{ left: -20, right: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="t" tickFormatter={formatDuration} tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip labelFormatter={(t) => `At ${formatDuration(t)}`} formatter={(v) => [v, 'People']} />
                  <ReferenceLine y={log.threshold} stroke="#d97706" strokeDasharray="5 4" label={{ value: 'Threshold', fontSize: 11, fill: '#b45309', position: 'insideTopRight' }} />
                  <ReferenceLine x={Math.round(time)} stroke="#94a3b8" />
                  <Area type="monotone" dataKey="count" stroke="#1f3a5f" fill="#dde5f0" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>
      )}

      <section className="card overflow-hidden">
        <h2 className="border-b border-slate-200 px-4 py-3 font-semibold">Detection history</h2>
        {!history ? <Spinner /> : history.items.length === 0 ? <EmptyState title="No videos analysed yet" text="Upload a video above to see crowd counts and alerts here." /> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px]">
              <thead className="bg-slate-50"><tr><th className="th">Video</th><th className="th">Analysed</th><th className="th">Peak</th><th className="th">Limit</th><th className="th">Status</th><th className="th">Review</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {history.items.map((l) => (
                  <tr key={l._id} onClick={() => { show(l._id); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className={`cursor-pointer hover:bg-slate-50 ${log?._id === l._id ? 'bg-navy-50/50' : ''}`}>
                    <td className="td max-w-[220px] truncate font-medium">{l.videoName}</td>
                    <td className="td whitespace-nowrap">{formatDateTime(l.createdAt)}</td>
                    <td className="td">{l.peakCount}</td>
                    <td className="td">{l.threshold}</td>
                    <td className="td"><StatusBadge status={l.status} /></td>
                    <td className="td whitespace-nowrap text-slate-500">{l.status === 'Overcrowded' ? REVIEW_LABEL[l.reviewStatus] : '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {history && <Pagination page={history.page} pages={history.pages} onChange={setPage} />}
      </section>
    </>
  );
}
