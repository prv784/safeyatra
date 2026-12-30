import { useState } from 'react';
import toast from 'react-hot-toast';
import api, { errorMessage } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { ErrorMessage, Field, PageHeader } from '../../components/ui.jsx';
import ChangePasswordCard from '../../components/ChangePasswordCard.jsx';

export default function Profile() {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState({ name: user.name, phone: user.phone, contactName: user.emergencyContact?.name || '', contactPhone: user.emergencyContact?.phone || '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const { data } = await api.patch('/auth/me', { name: form.name, phone: form.phone, emergencyContact: { name: form.contactName, phone: form.contactPhone } });
      setUser(data.user);
      toast.success('Profile saved.');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="My profile" text="Responders use these details to reach you." />
      <form onSubmit={save} className="card max-w-xl space-y-4 p-5">
        <ErrorMessage message={error} />
        <Field label="Email"><input className="input" value={user.email} disabled /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name"><input className="input" value={form.name} onChange={set('name')} /></Field>
          <Field label="Phone number"><input className="input" value={form.phone} onChange={set('phone')} /></Field>
        </div>
        <div className="border-t border-slate-100 pt-4">
          <h2 className="mb-1 font-semibold">Emergency contact</h2>
          <p className="mb-3 text-sm text-slate-500">If you send an SOS, we include this contact for the response team.</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Contact name"><input className="input" value={form.contactName} onChange={set('contactName')} /></Field>
            <Field label="Contact phone"><input className="input" value={form.contactPhone} onChange={set('contactPhone')} /></Field>
          </div>
        </div>
        <div className="flex justify-end"><button className="btn-primary" disabled={busy}>{busy ? 'Saving...' : 'Save changes'}</button></div>
      </form>
      <ChangePasswordCard />
    </div>
  );
}
