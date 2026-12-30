import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Marker, Popup } from 'react-leaflet';
import { Search } from 'lucide-react';
import api, { errorMessage } from '../../api/client.js';
import { useLive } from '../../context/NotificationContext.jsx';
import { BaseMap, FitBounds, Legend, ServiceMarkers, fetchServices, pinIcon } from '../../components/Maps.jsx';
import { ErrorMessage, PageHeader } from '../../components/ui.jsx';
import { CATEGORIES, formatDateTime } from '../../utils/format.js';

export default function AdminMap() {
  const mapRef = useRef(null);
  const [incidents, setIncidents] = useState([]);
  const [sos, setSos] = useState([]);
  const [places, setPlaces] = useState([]);
  const [show, setShow] = useState({ incidents: true, sos: true });
  const [loadingServices, setLoadingServices] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    Promise.all([api.get('/incidents?limit=200'), api.get('/sos?status=open&limit=100')])
      .then(([i, s]) => {
        setIncidents(i.data.items.filter((x) => x.location?.lat !== undefined));
        setSos(s.data.items.filter((x) => x.location?.lat !== undefined));
        setError('');
      })
      .catch((e) => setError(errorMessage(e)));
  }, []);
  useEffect(load, [load]);
  useLive(['incident:new', 'incident:updated', 'sos:new', 'sos:updated'], load);

  const searchServices = async () => {
    const map = mapRef.current;
    if (map.getZoom() < 11) return setError('Zoom in to a city or neighbourhood first, then search for hospitals and police stations.');
    const c = map.getCenter();
    setLoadingServices(true);
    setError('');
    try {
      setPlaces(await fetchServices(c.lat, c.lng, 6000));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingServices(false);
    }
  };

  const points = [...incidents, ...sos].map((x) => [x.location.lat, x.location.lng]);

  return (
    <>
      <PageHeader title="Live map" text="Reported incidents, open SOS alerts and nearby emergency services." actions={<button className="btn-primary" onClick={searchServices} disabled={loadingServices}><Search className="h-4 w-4" />{loadingServices ? 'Searching...' : 'Show hospitals and police nearby'}</button>} />
      <div className="mb-3 flex flex-wrap gap-4 text-sm">
        <label className="flex items-center gap-2"><input type="checkbox" checked={show.incidents} onChange={(e) => setShow({ ...show, incidents: e.target.checked })} /> Incidents ({incidents.length})</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={show.sos} onChange={(e) => setShow({ ...show, sos: e.target.checked })} /> Open SOS alerts ({sos.length})</label>
      </div>
      <div className="mb-3"><ErrorMessage message={error} /></div>
      <BaseMap className="h-[62vh] min-h-[380px]" mapRef={mapRef}>
        <FitBounds points={points} />
        {show.incidents && incidents.map((i) => (
          <Marker key={i._id} position={[i.location.lat, i.location.lng]} icon={pinIcon(i.status, '!')}>
            <Popup>
              <strong>{CATEGORIES[i.category]}</strong> ({i.status})<br />
              {i.tourist?.name} · {formatDateTime(i.createdAt)}<br />
              {i.description.slice(0, 100)}{i.description.length > 100 ? '...' : ''}<br />
              <Link to={`/admin/incidents?open=${i._id}`}>Open incident</Link>
            </Popup>
          </Marker>
        ))}
        {show.sos && sos.map((s) => (
          <Marker key={s._id} position={[s.location.lat, s.location.lng]} icon={pinIcon('sos', 'SOS')} zIndexOffset={1000}>
            <Popup>
              <strong>SOS: {s.tourist?.name}</strong> ({s.status})<br />{s.tourist?.phone}<br />{formatDateTime(s.createdAt)}<br />
              <Link to="/admin/sos">Manage alert</Link>
            </Popup>
          </Marker>
        ))}
        <ServiceMarkers places={places} />
      </BaseMap>
      <Legend items={[['sos', 'Open SOS'], ['Pending', 'Pending'], ['Under Review', 'Under review'], ['Assigned', 'Assigned'], ['Resolved', 'Resolved'], ['hospital', 'Hospital (H)'], ['police', 'Police (P)']]} />
    </>
  );
}
