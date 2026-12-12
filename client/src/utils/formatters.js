import { CATEGORIES, STATUSES } from './constants';

export function formatCategory(cat) {
  return CATEGORIES.find((c) => c.value === cat)?.label || cat;
}

export function formatStatus(status) {
  return STATUSES.find((s) => s.value === status)?.label || status;
}

export function formatCoords(coordinates) {
  if (!Array.isArray(coordinates) || coordinates.length !== 2) return '—';
  const [lng, lat] = coordinates;
  return `${Number(lat).toFixed(5)}, ${Number(lng).toFixed(5)}`;
}

export function formatRelativeTime(isoDate) {
  if (!isoDate) return '—';
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export function formatTimestamp(isoDate) {
  if (!isoDate) return '—';
  const dt = new Date(isoDate);
  return dt.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export function formatDurationHours(startIso, endIso) {
  if (!startIso || !endIso) return '—';
  const hrs = (new Date(endIso).getTime() - new Date(startIso).getTime()) / 3600000;
  if (!Number.isFinite(hrs) || hrs < 0) return '—';
  if (hrs < 1) return `${Math.round(hrs * 60)}m`;
  return `${hrs.toFixed(1)}h`;
}
