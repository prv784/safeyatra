const STYLES = {
  Pending: 'bg-amber-50 text-amber-700 ring-amber-200',
  'Under Review': 'bg-sky-50 text-sky-700 ring-sky-200',
  Assigned: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  Resolved: 'bg-leaf-50 text-leaf-700 ring-leaf-200',
  Active: 'bg-red-50 text-red-700 ring-red-200',
  Acknowledged: 'bg-amber-50 text-amber-700 ring-amber-200',
  Cancelled: 'bg-slate-100 text-slate-600 ring-slate-200',
  Normal: 'bg-leaf-50 text-leaf-700 ring-leaf-200',
  Overcrowded: 'bg-red-50 text-red-700 ring-red-200',
};

export default function StatusBadge({ status }) {
  return <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${STYLES[status] || STYLES.Cancelled}`}>{status}</span>;
}

export function StatusTracker({ status, history = [] }) {
  const steps = ['Pending', 'Under Review', 'Assigned', 'Resolved'];
  const current = steps.indexOf(status);
  const when = (s) => history.slice().reverse().find((h) => h.status === s)?.at;
  return (
    <ol className="grid grid-cols-4 gap-1">
      {steps.map((step, i) => (
        <li key={step} className="text-center">
          <div className="flex items-center">
            <span className={`h-0.5 flex-1 ${i === 0 ? 'bg-transparent' : i <= current ? 'bg-leaf-500' : 'bg-slate-200'}`} />
            <span className={`mx-1 h-3.5 w-3.5 rounded-full border-2 ${i <= current ? 'border-leaf-500 bg-leaf-500' : 'border-slate-300 bg-white'}`} />
            <span className={`h-0.5 flex-1 ${i === steps.length - 1 ? 'bg-transparent' : i < current ? 'bg-leaf-500' : 'bg-slate-200'}`} />
          </div>
          <p className={`mt-1.5 text-xs ${i <= current ? 'font-medium text-slate-800' : 'text-slate-400'}`}>{step}</p>
          {when(step) && <p className="text-[11px] text-slate-400">{new Date(when(step)).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}</p>}
        </li>
      ))}
    </ol>
  );
}
