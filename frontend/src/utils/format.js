export const CATEGORIES = {
  theft: 'Theft or robbery',
  medical: 'Medical emergency',
  accident: 'Accident',
  lost_person: 'Lost person',
  unsafe_location: 'Unsafe location',
  other: 'Other emergency',
};

export const INCIDENT_STATUSES = ['Pending', 'Under Review', 'Assigned', 'Resolved'];

export const TEAM_TYPES = { police: 'Police', medical: 'Medical', fire: 'Fire', rescue: 'Rescue', general: 'General' };

export const EMERGENCY_NUMBERS = [
  { name: 'National emergency', number: '112' },
  { name: 'Police', number: '100' },
  { name: 'Ambulance', number: '102' },
  { name: 'Fire', number: '101' },
  { name: 'Tourist helpline', number: '1363' },
  { name: 'Women helpline', number: '1091' },
];

export const formatDateTime = (value) =>
  value ? new Date(value).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-';

export const formatDate = (value) =>
  value ? new Date(value).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '-';

export function timeAgo(value) {
  const seconds = Math.max(1, Math.round((Date.now() - new Date(value).getTime()) / 1000));
  if (seconds < 60) return 'just now';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.round(hours / 24);
  return `${days} day${days === 1 ? '' : 's'} ago`;
}

export const formatDuration = (seconds) => {
  if (seconds === undefined || seconds === null) return '-';
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
};

export const osmLink = (lat, lng) => `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=17/${lat}/${lng}`;

// Value for <input type="datetime-local"> in the user's own time zone.
export const toLocalInputValue = (date = new Date()) => {
  const shifted = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return shifted.toISOString().slice(0, 16);
};
