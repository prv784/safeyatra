import { useEffect } from 'react';
import { MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

export const INDIA_CENTER = [22.97, 78.65];

const PIN_COLORS = {
  Pending: '#d97706',
  'Under Review': '#0284c7',
  Assigned: '#4f46e5',
  Resolved: '#2d7d56',
  sos: '#dc2626',
  hospital: '#2d7d56',
  police: '#1f3a5f',
  me: '#0ea5e9',
  pick: '#1f3a5f',
};

const iconCache = {};
export function pinIcon(kind, text = '') {
  const key = `${kind}-${text}`;
  if (!iconCache[key]) {
    iconCache[key] = L.divIcon({
      className: '',
      html: `<div class="pin" style="background:${PIN_COLORS[kind] || '#475569'}">${text}</div>`,
      iconSize: [26, 26],
      iconAnchor: [13, 13],
      popupAnchor: [0, -12],
    });
  }
  return iconCache[key];
}

export function BaseMap({ children, className = 'h-[420px]', center = INDIA_CENTER, zoom = 5, mapRef }) {
  return (
    <MapContainer center={center} zoom={zoom} className={`${className} z-0 w-full rounded-lg border border-slate-200`} ref={mapRef} scrollWheelZoom>
      <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      {children}
    </MapContainer>
  );
}

export function FitBounds({ points }) {
  const map = useMap();
  useEffect(() => {
    if (!points.length) return;
    if (points.length === 1) map.setView(points[0], 14);
    else map.fitBounds(L.latLngBounds(points), { padding: [40, 40], maxZoom: 15 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [points.length]);
  return null;
}

// Click the map to drop a pin. Used on the incident form.
export function LocationPicker({ value, onChange }) {
  function Clicker() {
    useMapEvents({ click: (e) => onChange({ lat: e.latlng.lat, lng: e.latlng.lng }) });
    return null;
  }
  function Follow() {
    const map = useMap();
    useEffect(() => {
      if (value) map.setView([value.lat, value.lng], Math.max(map.getZoom(), 15));
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [value?.lat, value?.lng]);
    return null;
  }
  return (
    <BaseMap className="h-56">
      <Clicker />
      <Follow />
      {value && <Marker position={[value.lat, value.lng]} icon={pinIcon('pick', '!')} />}
    </BaseMap>
  );
}

// Hospitals and police stations from OpenStreetMap (Overpass API). Results are cached per area.
const serviceCache = new Map();
export async function fetchServices(lat, lng, radius = 5000) {
  const key = `${lat.toFixed(2)},${lng.toFixed(2)},${radius}`;
  if (serviceCache.has(key)) return serviceCache.get(key);
  const query = `[out:json][timeout:25];(nwr["amenity"="hospital"](around:${radius},${lat},${lng});nwr["amenity"="police"](around:${radius},${lat},${lng}););out center 80;`;
  const response = await fetch('https://overpass-api.de/api/interpreter', { method: 'POST', body: `data=${encodeURIComponent(query)}`, headers: { 'Content-Type': 'application/x-www-form-urlencoded' } });
  if (!response.ok) throw new Error('The map service is busy. Try again in a minute.');
  const data = await response.json();
  const places = data.elements
    .map((el) => ({
      id: `${el.type}${el.id}`,
      kind: el.tags?.amenity === 'police' ? 'police' : 'hospital',
      name: el.tags?.name || (el.tags?.amenity === 'police' ? 'Police station' : 'Hospital'),
      phone: el.tags?.phone || el.tags?.['contact:phone'],
      lat: el.lat ?? el.center?.lat,
      lng: el.lon ?? el.center?.lon,
    }))
    .filter((p) => p.lat !== undefined);
  serviceCache.set(key, places);
  return places;
}

export function ServiceMarkers({ places }) {
  return places.map((p) => (
    <Marker key={p.id} position={[p.lat, p.lng]} icon={pinIcon(p.kind, p.kind === 'police' ? 'P' : 'H')}>
      <Popup>
        <strong>{p.name}</strong>
        <br />
        {p.kind === 'police' ? 'Police station' : 'Hospital'}
        {p.phone && (
          <>
            <br />
            {p.phone}
          </>
        )}
      </Popup>
    </Marker>
  ));
}

export const Legend = ({ items }) => (
  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
    {items.map(([color, label]) => (
      <span key={label} className="flex items-center gap-1.5">
        <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: PIN_COLORS[color] }} />
        {label}
      </span>
    ))}
  </div>
);
