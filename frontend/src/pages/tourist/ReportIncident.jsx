import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ImagePlus, LocateFixed, X } from 'lucide-react';
import api, { errorMessage } from '../../api/client.js';
import { ErrorMessage, Field, PageHeader } from '../../components/ui.jsx';
import { LocationPicker } from '../../components/Maps.jsx';
import { CATEGORIES, toLocalInputValue } from '../../utils/format.js';

export default function ReportIncident() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ category: '', description: '', address: '', incidentTime: toLocalInputValue() });
  const [coords, setCoords] = useState(null);
  const [image, setImage] = useState(null);
  const [locating, setLocating] = useState(false);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  // The browser asks for permission here, so GPS is only read when the tourist clicks.
  const useMyLocation = () => {
    if (!navigator.geolocation) return toast.error('This browser cannot share a location.');
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => { setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude }); setLocating(false); },
      () => { setLocating(false); toast.error('Location permission was blocked. Pick a point on the map or type an address instead.'); },
      { enableHighAccuracy: true, timeout: 12000 }
    );
  };

  const chooseImage = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return setErrors({ ...errors, image: 'Use a JPG, PNG or WebP image.' });
    if (file.size > 5 * 1024 * 1024) return setErrors({ ...errors, image: 'The image must be smaller than 5 MB.' });
    setErrors({ ...errors, image: undefined });
    setImage(file);
  };

  const check = () => {
    const found = {};
    if (!form.category) found.category = 'Choose a category.';
    if (form.description.trim().length < 10) found.description = 'Describe what happened (at least 10 characters).';
    if (!coords && !form.address.trim()) found.location = 'Add a location: use GPS, click the map, or type an address.';
    if (new Date(form.incidentTime) > new Date(Date.now() + 5 * 60000)) found.incidentTime = 'The time cannot be in the future.';
    setErrors(found);
    return Object.keys(found).length === 0;
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!check()) return;
    const body = new FormData();
    body.append('category', form.category);
    body.append('description', form.description.trim());
    body.append('incidentTime', new Date(form.incidentTime).toISOString());
    if (form.address.trim()) body.append('address', form.address.trim());
    if (coords) { body.append('lat', coords.lat); body.append('lng', coords.lng); }
    if (image) body.append('image', image);
    setBusy(true);
    try {
      await api.post('/incidents', body);
      toast.success('Incident reported. You can follow it under My incidents.');
      navigate('/incidents');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="Report an incident" text="Tell us what happened. If someone is in danger right now, call 112 or press SOS." />
      <form onSubmit={submit} className="card max-w-3xl space-y-5 p-5" noValidate>
        <ErrorMessage message={error} />
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Category" error={errors.category}>
            <select className="input" value={form.category} onChange={set('category')}>
              <option value="">Choose a category</option>
              {Object.entries(CATEGORIES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </Field>
          <Field label="When did it happen?" error={errors.incidentTime}>
            <input className="input" type="datetime-local" max={toLocalInputValue()} value={form.incidentTime} onChange={set('incidentTime')} />
          </Field>
        </div>

        <Field label="What happened?" error={errors.description} hint={`${form.description.length}/1000`}>
          <textarea className="input min-h-28" maxLength={1000} value={form.description} onChange={set('description')} placeholder="Describe the situation, who was involved and anything that will help responders." />
        </Field>

        <div>
          <span className="label">Location</span>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <button type="button" className="btn-outline" onClick={useMyLocation} disabled={locating}>
              <LocateFixed className="h-4 w-4" /> {locating ? 'Finding you...' : 'Use my current location'}
            </button>
            {coords && (
              <span className="flex items-center gap-1 text-sm text-slate-600">
                {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
                <button type="button" onClick={() => setCoords(null)} className="rounded p-0.5 text-slate-400 hover:text-slate-700" aria-label="Remove coordinates"><X className="h-4 w-4" /></button>
              </span>
            )}
          </div>
          <LocationPicker value={coords} onChange={setCoords} />
          <p className="mt-1 text-xs text-slate-500">Click the map to drop a pin. Your GPS position is only shared if you use the button above.</p>
          <input className="input mt-2" placeholder="Landmark or address (optional if you set a pin)" maxLength={200} value={form.address} onChange={set('address')} />
          {errors.location && <p className="mt-1 text-xs text-red-600">{errors.location}</p>}
        </div>

        <Field label="Photo (optional)" error={errors.image} hint="JPG, PNG or WebP, up to 5 MB. Only you and the response team can see it.">
          {image ? (
            <div className="flex items-center gap-3 rounded-md border border-slate-200 p-2">
              <img src={URL.createObjectURL(image)} alt="Selected" className="h-14 w-14 rounded object-cover" />
              <span className="flex-1 truncate text-sm">{image.name}</span>
              <button type="button" className="btn-ghost btn-sm" onClick={() => setImage(null)}>Remove</button>
            </div>
          ) : (
            <label className="flex cursor-pointer items-center gap-2 rounded-md border border-dashed border-slate-300 px-3 py-3 text-sm text-slate-600 hover:bg-slate-50">
              <ImagePlus className="h-5 w-5" /> Choose a photo
              <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={chooseImage} />
            </label>
          )}
        </Field>

        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
          <button type="button" className="btn-outline" onClick={() => navigate(-1)}>Cancel</button>
          <button className="btn-primary" disabled={busy}>{busy ? 'Submitting...' : 'Submit report'}</button>
        </div>
      </form>
    </>
  );
}
