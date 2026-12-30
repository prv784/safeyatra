import { AlertCircle, ChevronLeft, ChevronRight, Inbox, Loader2 } from 'lucide-react';

export const Spinner = ({ label = 'Loading...' }) => (
  <div className="flex items-center justify-center gap-2 py-10 text-sm text-slate-500" role="status">
    <Loader2 className="h-4 w-4 animate-spin" /> {label}
  </div>
);

export const EmptyState = ({ title, text, action }) => (
  <div className="flex flex-col items-center px-4 py-10 text-center">
    <Inbox className="mb-2 h-8 w-8 text-slate-300" />
    <p className="font-medium text-slate-700">{title}</p>
    {text && <p className="mt-1 max-w-sm text-sm text-slate-500">{text}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const ErrorMessage = ({ message, onRetry }) =>
  message ? (
    <div className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700" role="alert">
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="flex-1">{message}</div>
      {onRetry && (
        <button onClick={onRetry} className="font-medium underline">
          Try again
        </button>
      )}
    </div>
  ) : null;

export const PageHeader = ({ title, text, actions }) => (
  <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
    <div>
      <h1 className="text-xl font-semibold">{title}</h1>
      {text && <p className="mt-0.5 text-sm text-slate-500">{text}</p>}
    </div>
    {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
  </div>
);

export const StatCard = ({ label, value, icon: Icon, tone = 'navy', onClick }) => {
  const tones = { navy: 'bg-navy-50 text-navy-700', green: 'bg-leaf-50 text-leaf-700', red: 'bg-red-50 text-red-600', amber: 'bg-amber-50 text-amber-600' };
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag onClick={onClick} className={`card flex items-center gap-3 p-4 text-left ${onClick ? 'hover:border-navy-200' : ''}`}>
      <span className={`flex h-10 w-10 items-center justify-center rounded-md ${tones[tone]}`}>
        <Icon className="h-5 w-5" />
      </span>
      <span>
        <span className="block text-2xl font-semibold leading-tight text-slate-900">{value ?? '-'}</span>
        <span className="text-sm text-slate-500">{label}</span>
      </span>
    </Tag>
  );
};

export const Pagination = ({ page, pages, onChange }) =>
  pages > 1 ? (
    <div className="flex items-center justify-between border-t border-slate-200 px-4 py-2.5 text-sm text-slate-600">
      <span>
        Page {page} of {pages}
      </span>
      <div className="flex gap-1">
        <button className="btn-outline btn-sm" disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Previous page">
          <ChevronLeft className="h-4 w-4" />
        </button>
        <button className="btn-outline btn-sm" disabled={page >= pages} onClick={() => onChange(page + 1)} aria-label="Next page">
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  ) : null;

export const Field = ({ label, error, hint, children }) => (
  <div>
    <label className="label">{label}</label>
    {children}
    {hint && !error && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
  </div>
);
