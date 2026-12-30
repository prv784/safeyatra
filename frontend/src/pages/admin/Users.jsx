import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Search, UserPlus } from 'lucide-react';
import api, { errorMessage } from '../../api/client.js';
import { EmptyState, ErrorMessage, Field, PageHeader, Pagination, Spinner } from '../../components/ui.jsx';
import Modal, { ConfirmModal } from '../../components/Modal.jsx';
import { formatDate } from '../../utils/format.js';

const EMPTY_ADMIN = { name: '', email: '', phone: '', password: '' };

function AddAdminModal({ onClose, onCreated }) {
  const [form, setForm] = useState(EMPTY_ADMIN);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => {
    setForm((prev) => ({ ...prev, [key]: e.target.value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: '' }));
  };

  const validateForm = () => {
    const found = {};
    if (form.name.trim().length < 2) found.name = 'Enter full name (at least 2 characters).';
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) found.email = 'Enter a valid email address.';
    if (!/^\+?[0-9\s-]{8,15}$/.test(form.phone.trim())) found.phone = 'Enter a valid phone number, e.g. +91 98765 43210.';
    if (form.password.length < 8 || !/[A-Za-z]/.test(form.password) || !/\d/.test(form.password)) {
      found.password = 'Use at least 8 characters with a letter and a number.';
    }
    setErrors(found);
    return Object.keys(found).length === 0;
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!validateForm()) return;
    setBusy(true);
    try {
      await api.post('/admin/users', {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
      });
      toast.success('Administrator account created.');
      onCreated();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title="Add administrator" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <ErrorMessage message={error} />
        <Field label="Full name" error={errors.name}>
          <input className="input" required placeholder="e.g. Priya Sharma" value={form.name} onChange={set('name')} />
        </Field>
        <Field label="Email" error={errors.email}>
          <input type="email" className="input" required placeholder="admin@safeyatra.in" value={form.email} onChange={set('email')} />
        </Field>
        <Field label="Phone" error={errors.phone}>
          <input className="input" required placeholder="+91 98765 43210" value={form.phone} onChange={set('phone')} />
        </Field>
        <Field label="Password" error={errors.password} hint="At least 8 characters with a letter and a number.">
          <input type="password" className="input" required value={form.password} onChange={set('password')} />
        </Field>
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" className="btn-outline" onClick={onClose} disabled={busy}>Cancel</button>
          <button type="submit" className="btn-primary" disabled={busy}>{busy ? 'Creating...' : 'Create admin'}</button>
        </div>
      </form>
    </Modal>
  );
}

export default function Users() {
  const [q, setQ] = useState('');
  const [role, setRole] = useState('tourist');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [target, setTarget] = useState(null);
  const [addingAdmin, setAddingAdmin] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    api.get('/admin/users', { params: { q: q || undefined, role: role || undefined, page, limit: 10 } }).then(({ data: d }) => { setData(d); setError(''); }).catch((e) => setError(errorMessage(e)));
  }, [q, role, page]);
  useEffect(() => { const t = setTimeout(load, 300); return () => clearTimeout(t); }, [load]);

  const toggle = async () => {
    setBusy(true);
    try {
      await api.patch(`/admin/users/${target._id}`, { isActive: !target.isActive });
      toast.success(target.isActive ? 'Account deactivated.' : 'Account reactivated.');
      setTarget(null);
      load();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleAdminCreated = () => {
    setAddingAdmin(false);
    setPage(1);
    if (role === 'tourist') {
      setRole('admin');
    } else {
      load();
    }
  };

  return (
    <>
      <PageHeader
        title="Users"
        text="Registered tourists and administrators."
        actions={
          <button className="btn-primary" onClick={() => setAddingAdmin(true)}>
            <UserPlus className="h-4 w-4" /> Add admin
          </button>
        }
      />
      <div className="card mb-4 flex flex-wrap gap-3 p-4">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input className="input pl-9" placeholder="Search name, email or phone" value={q} onChange={(e) => { setPage(1); setQ(e.target.value); }} />
        </div>
        <select className="input w-auto" value={role} onChange={(e) => { setPage(1); setRole(e.target.value); }} aria-label="Role">
          <option value="tourist">Tourists</option><option value="admin">Administrators</option><option value="">Everyone</option>
        </select>
      </div>
      <div className="card overflow-hidden">
        {error ? <div className="p-4"><ErrorMessage message={error} onRetry={load} /></div> : !data ? <Spinner /> : data.items.length === 0 ? <EmptyState title="No users found" /> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px]">
              <thead className="bg-slate-50"><tr><th className="th">Name</th><th className="th">Contact</th><th className="th">Joined</th><th className="th">Incidents</th><th className="th">Account</th><th className="th" /></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {data.items.map((u) => (
                  <tr key={u._id}>
                    <td className="td font-medium">{u.name}{u.role === 'admin' && <span className="ml-2 rounded bg-navy-50 px-1.5 py-0.5 text-xs text-navy-700">Admin</span>}</td>
                    <td className="td">{u.email}<span className="block text-xs text-slate-500">{u.phone}</span></td>
                    <td className="td whitespace-nowrap">{formatDate(u.createdAt)}</td>
                    <td className="td">{u.role === 'admin' ? '-' : u.incidentCount}</td>
                    <td className="td"><span className={`text-xs font-medium ${u.isActive ? 'text-leaf-700' : 'text-red-600'}`}>{u.isActive ? 'Active' : 'Deactivated'}</span></td>
                    <td className="td text-right">{u.role !== 'admin' && <button className="btn-outline btn-sm" onClick={() => setTarget(u)}>{u.isActive ? 'Deactivate' : 'Reactivate'}</button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {data && <Pagination page={data.page} pages={data.pages} onChange={setPage} />}
      </div>
      {addingAdmin && <AddAdminModal onClose={() => setAddingAdmin(false)} onCreated={handleAdminCreated} />}
      {target && <ConfirmModal title={target.isActive ? `Deactivate ${target.name}?` : `Reactivate ${target.name}?`} text={target.isActive ? 'They will be logged out and will not be able to log in or send alerts until you reactivate the account.' : 'They will be able to log in again.'} confirmLabel={target.isActive ? 'Deactivate' : 'Reactivate'} cancelLabel="Cancel" danger={target.isActive} busy={busy} onConfirm={toggle} onClose={() => setTarget(null)} />}
    </>
  );
}
