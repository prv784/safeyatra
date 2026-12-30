import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Pencil, Phone, Plus, Trash2 } from 'lucide-react';
import api, { errorMessage } from '../../api/client.js';
import { EmptyState, ErrorMessage, Field, PageHeader, Spinner } from '../../components/ui.jsx';
import Modal, { ConfirmModal } from '../../components/Modal.jsx';
import { TEAM_TYPES } from '../../utils/format.js';

const EMPTY = { name: '', type: 'general', phone: '', contactPerson: '', area: '', isAvailable: true };

function TeamForm({ team, onClose, onSaved }) {
  const [form, setForm] = useState(team ? { ...EMPTY, ...team } : EMPTY);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const body = { name: form.name, type: form.type, phone: form.phone, contactPerson: form.contactPerson, area: form.area, isAvailable: form.isAvailable };
      if (team) await api.patch(`/teams/${team._id}`, body);
      else await api.post('/teams', body);
      toast.success(team ? 'Team updated.' : 'Team created.');
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={team ? 'Edit team' : 'New response team'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <ErrorMessage message={error} />
        <Field label="Team name"><input className="input" required value={form.name} onChange={set('name')} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Type"><select className="input" value={form.type} onChange={set('type')}>{Object.entries(TEAM_TYPES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
          <Field label="Phone"><input className="input" required value={form.phone} onChange={set('phone')} /></Field>
          <Field label="Contact person"><input className="input" value={form.contactPerson || ''} onChange={set('contactPerson')} /></Field>
          <Field label="Area covered"><input className="input" value={form.area || ''} onChange={set('area')} /></Field>
        </div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.isAvailable} onChange={(e) => setForm({ ...form, isAvailable: e.target.checked })} /> Available for new cases</label>
        <div className="flex justify-end gap-2"><button type="button" className="btn-outline" onClick={onClose}>Cancel</button><button className="btn-primary" disabled={busy}>{busy ? 'Saving...' : 'Save team'}</button></div>
      </form>
    </Modal>
  );
}

export default function Teams() {
  const [teams, setTeams] = useState(null);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null); // null = closed, {} = new, team = edit
  const [removing, setRemoving] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    api.get('/teams').then(({ data }) => { setTeams(data.items); setError(''); }).catch((e) => setError(errorMessage(e)));
  }, []);
  useEffect(load, [load]);

  const remove = async () => {
    setBusy(true);
    try {
      await api.delete(`/teams/${removing._id}`);
      toast.success('Team deleted.');
      setRemoving(null);
      load();
    } catch (err) {
      toast.error(errorMessage(err));
      setRemoving(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="Response teams" text="Teams you can assign incidents and SOS alerts to." actions={<button className="btn-primary" onClick={() => setEditing({})}><Plus className="h-4 w-4" /> New team</button>} />
      {error ? <ErrorMessage message={error} onRetry={load} /> : !teams ? <Spinner /> : teams.length === 0 ? (
        <div className="card"><EmptyState title="No teams yet" text="Add the police, medical and rescue teams you work with." action={<button className="btn-primary" onClick={() => setEditing({})}>Add a team</button>} /></div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[640px]">
            <thead className="bg-slate-50"><tr><th className="th">Team</th><th className="th">Type</th><th className="th">Contact</th><th className="th">Area</th><th className="th">Open cases</th><th className="th">Availability</th><th className="th" /></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {teams.map((t) => (
                <tr key={t._id}>
                  <td className="td font-medium">{t.name}</td>
                  <td className="td">{TEAM_TYPES[t.type]}</td>
                  <td className="td"><a href={`tel:${t.phone}`} className="inline-flex items-center gap-1 text-navy-600 hover:underline"><Phone className="h-3.5 w-3.5" />{t.phone}</a>{t.contactPerson && <span className="block text-xs text-slate-500">{t.contactPerson}</span>}</td>
                  <td className="td">{t.area || '-'}</td>
                  <td className="td">{t.openCases}</td>
                  <td className="td"><span className={`text-xs font-medium ${t.isAvailable ? 'text-leaf-700' : 'text-slate-500'}`}>{t.isAvailable ? 'Available' : 'Unavailable'}</span></td>
                  <td className="td whitespace-nowrap text-right">
                    <button className="btn-ghost btn-sm" onClick={() => setEditing(t)} aria-label={`Edit ${t.name}`}><Pencil className="h-4 w-4" /></button>
                    <button className="btn-ghost btn-sm text-red-600" onClick={() => setRemoving(t)} aria-label={`Delete ${t.name}`}><Trash2 className="h-4 w-4" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {editing && <TeamForm team={editing._id ? editing : null} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load(); }} />}
      {removing && <ConfirmModal title="Delete this team?" text={`"${removing.name}" will be removed. Teams that still have open cases cannot be deleted.`} confirmLabel="Delete team" cancelLabel="Cancel" danger busy={busy} onConfirm={remove} onClose={() => setRemoving(null)} />}
    </>
  );
}
