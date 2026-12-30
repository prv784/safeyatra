import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Download } from 'lucide-react';
import api, { errorMessage } from '../../api/client.js';
import { ErrorMessage, PageHeader, Spinner } from '../../components/ui.jsx';

const COLORS = ['#1f3a5f', '#3a9468', '#5f7fae', '#d97706', '#8da4c6', '#94a3b8'];
const PERIODS = [['daily', 'Daily (14 days)'], ['weekly', 'Weekly (8 weeks)'], ['monthly', 'Monthly (6 months)']];

const Panel = ({ title, children, note }) => (
  <section className="card p-4">
    <h2 className="mb-3 font-semibold">{title}</h2>
    {children}
    {note && <p className="mt-2 text-xs text-slate-500">{note}</p>}
  </section>
);

const Empty = () => <p className="py-16 text-center text-sm text-slate-500">Not enough data yet.</p>;

export default function Analytics() {
  const [data, setData] = useState(null);
  const [period, setPeriod] = useState('daily');
  const [error, setError] = useState('');
  const [range, setRange] = useState({ from: '', to: '' });

  useEffect(() => { api.get('/admin/analytics').then(({ data: d }) => setData(d)).catch((e) => setError(errorMessage(e))); }, []);

  const download = async (type) => {
    try {
      const { data: blob } = await api.get(`/admin/reports/${type}`, { params: { from: range.from || undefined, to: range.to || undefined }, responseType: 'blob' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `safeyatra-${type}-report.csv`;
      link.click();
      URL.revokeObjectURL(link.href);
    } catch (err) {
      toast.error(errorMessage(err, 'Could not create the report.'));
    }
  };

  if (error) return <ErrorMessage message={error} />;
  if (!data) return <Spinner />;

  const series = data[period];
  const hasIncidents = data.categories.length > 0;
  const status = ['Pending', 'Under Review', 'Assigned', 'Resolved'].map((s) => ({ name: s, value: data.statusCounts[s] || 0 }));
  const unresolved = status.slice(0, 3).reduce((sum, s) => sum + s.value, 0);

  return (
    <>
      <PageHeader title="Analytics and reports" text="How incidents are trending and how quickly they get resolved." />

      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <div className="card p-4"><p className="text-sm text-slate-500">Average time to resolve</p><p className="text-2xl font-semibold">{data.avgResolutionHours === null ? '-' : data.avgResolutionHours < 48 ? `${data.avgResolutionHours} hours` : `${(data.avgResolutionHours / 24).toFixed(1)} days`}</p><p className="text-xs text-slate-400">Across {data.resolvedCount} resolved incident{data.resolvedCount === 1 ? '' : 's'}</p></div>
        <div className="card p-4"><p className="text-sm text-slate-500">Still unresolved</p><p className="text-2xl font-semibold">{unresolved}</p></div>
        <div className="card p-4"><p className="text-sm text-slate-500">Resolved</p><p className="text-2xl font-semibold">{data.statusCounts.Resolved || 0}</p></div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="lg:col-span-2">
          <Panel title="Incidents over time">
            <div className="mb-3 flex flex-wrap gap-1.5">
              {PERIODS.map(([v, l]) => <button key={v} onClick={() => setPeriod(v)} className={`rounded-full border px-3 py-1 text-sm ${period === v ? 'border-navy-700 bg-navy-700 text-white' : 'border-slate-300 text-slate-600 hover:bg-slate-50'}`}>{l}</button>)}
            </div>
            <div className="h-72">
              <ResponsiveContainer>
                <BarChart data={series} margin={{ left: -20, right: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} interval="preserveStartEnd" />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="resolved" name="Resolved" stackId="a" fill="#3a9468" />
                  <Bar dataKey="pending" name="Not resolved" stackId="a" fill="#1f3a5f" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Panel>
        </div>

        <Panel title="Incidents by category">
          {!hasIncidents ? <Empty /> : (
            <div className="h-64">
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={data.categories} dataKey="count" nameKey="label" outerRadius={90} label={({ count }) => count}>
                    {data.categories.map((c, i) => <Cell key={c.category} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </Panel>

        <Panel title="Pending versus resolved">
          {!hasIncidents ? <Empty /> : (
            <div className="h-64">
              <ResponsiveContainer>
                <BarChart data={status} margin={{ left: -20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="value" name="Incidents">
                    {status.map((s) => <Cell key={s.name} fill={s.name === 'Resolved' ? '#3a9468' : '#1f3a5f'} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Panel>

        <div className="lg:col-span-2">
          <Panel title="Crowd detection history" note="Each point is the peak people count found in one analysed video. The dashed line is the threshold used for that run (latest shown).">
            {data.crowdHistory.length === 0 ? <Empty /> : (
              <div className="h-64">
                <ResponsiveContainer>
                  <LineChart data={data.crowdHistory} margin={{ left: -20, right: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(v, n) => [v, n === 'peak' ? 'Peak count' : n]} labelFormatter={(l, p) => `${l}${p?.[0]?.payload?.video ? ` - ${p[0].payload.video}` : ''}`} />
                    <ReferenceLine y={data.crowdHistory[data.crowdHistory.length - 1].threshold} stroke="#d97706" strokeDasharray="5 4" />
                    <Line type="monotone" dataKey="peak" name="peak" stroke="#1f3a5f" strokeWidth={2} dot={{ r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </Panel>
        </div>
      </div>

      <section className="card mt-6 p-4">
        <h2 className="font-semibold">Download reports</h2>
        <p className="mb-3 text-sm text-slate-500">CSV files open in Excel or Google Sheets. Leave the dates empty to include everything.</p>
        <div className="flex flex-wrap items-end gap-3">
          <label className="text-sm">From<input className="input mt-1" type="date" value={range.from} onChange={(e) => setRange({ ...range, from: e.target.value })} /></label>
          <label className="text-sm">To<input className="input mt-1" type="date" value={range.to} onChange={(e) => setRange({ ...range, to: e.target.value })} /></label>
          <button className="btn-outline" onClick={() => download('incidents')}><Download className="h-4 w-4" /> Incidents</button>
          <button className="btn-outline" onClick={() => download('sos')}><Download className="h-4 w-4" /> SOS alerts</button>
          <button className="btn-outline" onClick={() => download('crowd')}><Download className="h-4 w-4" /> Crowd detection</button>
        </div>
      </section>
    </>
  );
}
