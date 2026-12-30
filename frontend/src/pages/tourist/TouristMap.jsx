import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Marker, Popup } from 'react-leaflet';
import { LocateFixed, Search } from 'lucide-react';
import api, { errorMessage } from '../../api/client.js';
import { BaseMap, FitBounds, Legend, ServiceMarkers, fetchServices, pinIcon } from '../../components/Maps.jsx';
import { ErrorMessage, PageHeader } from '../../components/ui.jsx';
import { CATEGORIES, formatDate } from '../../utils/format.js';

export default function TouristMap() {
  const mapRef = useRef(null);
  const [incidents, setIncidents] = useState([]);
  const [places, setPlaces] = useState([]);
  const [me, setMe] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/incidents/mine?limit=100').then(({ data }) => setIncidents(data.items.filter((i) => i.location?.lat !== undefined))).catch((e) => setError(errorMessage(e)));
  }, []);

  const findServices = async (lat, lng) => {
    setLoading(true);
    setError('');
    try {
      const found = await fetchServices(lat, lng);
      setPlaces(found);
      if (!found.length) setError('No hospitals or police stations were found within 5 km of this spot.');
    } catch (err) {
      setError(err.message || 'Could not load nearby services.');
    } finally {
      setLoading(false);
    }
  };

  const locateMe = () => {
    if (!navigator.geolocation) return setError('This browser cannot share a location.');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const spot = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setMe(spot);
        mapRef.current?.setView([spot.lat, spot.lng], 14);
        findServices(spot.lat, spot.lng);
      },
      () => setError('Location permission was blocked. Move the map to your area and use "Search this area".'),
      { enableHighAccuracy: true, timeout: 12000 }
    );
  };

  const searchArea = () => {
    const c = mapRef.current.getCenter();
    if (mapRef.current.getZoom() < 11) return setError('Zoom in a little so we know which area to search.');
    findServices(c.lat, c.lng);
  };

  return (
    <>
      <PageHeader title="Safety map" text="Find hospitals and police stations near you, and see where your reports were filed." actions={<><button className="btn-outline" onClick={locateMe}><LocateFixed className="h-4 w-4" /> Find near me</button><button className="btn-primary" onClick={searchArea} disabled={loading}><Search className="h-4 w-4" /> {loading ? 'Searching...' : 'Search this area'}</button></>} />
      <div className="mb-3"><ErrorMessage message={error} /></div>
      <BaseMap className="h-[60vh] min-h-[360px]" mapRef={mapRef}>
        {!me && <FitBounds points={incidents.map((i) => [i.location.lat, i.location.lng])} />}
        {me && <Marker position={[me.lat, me.lng]} icon={pinIcon('me', '')}><Popup>You are here</Popup></Marker>}
        {incidents.map((i) => (
          <Marker key={i._id} position={[i.location.lat, i.location.lng]} icon={pinIcon(i.status, '!')}>
            <Popup>
              <strong>{CATEGORIES[i.category]}</strong><br />{i.status} · {formatDate(i.createdAt)}<br />
              <Link to={`/incidents?open=${i._id}`}>View details</Link>
            </Popup>
          </Marker>
        ))}
        <ServiceMarkers places={places} />
      </BaseMap>
      <Legend items={[['hospital', 'Hospital (H)'], ['police', 'Police station (P)'], ['me', 'You'], ['Pending', 'Your open report'], ['Resolved', 'Resolved report']]} />
      <p className="mt-3 text-xs text-slate-500">Hospital and police data comes from OpenStreetMap contributors and may be incomplete. In an emergency, call 112.</p>
    </>
  );
}
