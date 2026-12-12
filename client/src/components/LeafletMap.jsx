import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import L from 'leaflet';
import { MapContainer, TileLayer, Marker, useMap } from 'react-leaflet';
import { Crosshair, ThumbsUp, ArrowRight, X, Sun, Moon } from 'lucide-react';
import { DEFAULT_CENTER, STATUS_COLORS } from '../utils/constants';
import { StatusBadge, SeverityBadge } from './StatusBadge';
import { formatCategory, formatCoords, formatRelativeTime } from '../utils/formatters';

function createStatusIcon(status, severity, isSelected) {
  const color = STATUS_COLORS[status] || '#a3b9cf';
  const isCriticalOpen = status === 'open' && severity === 'critical';
  const ring = isSelected ? '0 0 0 3px #edf1f7, 0 4px 14px rgba(0,0,0,0.8)' : '0 2px 10px rgba(0,0,0,0.75)';

  return L.divIcon({
    className: 'custom-pin-wrapper',
    iconSize: [24, 24],
    iconAnchor: [12, 12],
    html: `<div class="civic-pin ${isCriticalOpen ? 'critical-pulse' : ''}" style="background:${color};color:${color};box-shadow:${ring};">
      <span style="width:7px;height:7px;border-radius:50%;background:#08090c;display:block;"></span>
    </div>`,
  });
}

function MapFlyController({ centerTarget }) {
  const map = useMap();

  useEffect(() => {
    const timer = setTimeout(() => map.invalidateSize(), 150);
    return () => clearTimeout(timer);
  }, [map]);

  useEffect(() => {
    if (centerTarget && Number.isFinite(centerTarget.lat) && Number.isFinite(centerTarget.lng)) {
      map.flyTo([centerTarget.lat, centerTarget.lng], centerTarget.zoom || 16, {
        duration: 0.7,
      });
    }
  }, [centerTarget, map]);

  return null;
}

export default function LeafletMap({
  issues,
  selectedIssue,
  onSelectIssue,
  onUpvote,
  upvotingId,
  centerTarget,
  onLocateMe,
  locating,
}) {
  const [darkBasemap, setDarkBasemap] = useState(true);

  return (
    <div className={`panel map-panel ${darkBasemap ? 'map-tiles-dark' : ''}`}>
      <div className="map-toolbar">
        <button
          type="button"
          className="btn btn-sm"
          onClick={() => setDarkBasemap((d) => !d)}
          title="Switch between Dark and Street basemap"
        >
          {darkBasemap ? <Sun size={14} /> : <Moon size={14} />}
          {darkBasemap ? 'Street Map' : 'Dark Map'}
        </button>
        <button
          type="button"
          className="btn btn-sm"
          onClick={onLocateMe}
          disabled={locating}
          title="Center map on your current GPS location"
        >
          <Crosshair size={14} />
          {locating ? 'Locating...' : 'Locate Me'}
        </button>
      </div>

      <MapContainer
        center={[DEFAULT_CENTER.lat, DEFAULT_CENTER.lng]}
        zoom={15}
        style={{ width: '100%', height: '100%' }}
        scrollWheelZoom
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
        />

        <MapFlyController centerTarget={centerTarget} />

        {issues.map((issue) => {
          const coords = issue.location?.coordinates;
          if (!Array.isArray(coords) || coords.length !== 2) return null;
          const [lng, lat] = coords;
          const isSelected = selectedIssue?._id === issue._id;

          return (
            <Marker
              key={issue._id}
              position={[lat, lng]}
              icon={createStatusIcon(issue.status, issue.severity, isSelected)}
              eventHandlers={{
                click: () => onSelectIssue(issue),
              }}
            />
          );
        })}
      </MapContainer>

      {selectedIssue && (
        <div className="map-drawer" role="dialog" aria-label={`Selected ticket ${selectedIssue.ticketCode}`}>
          <img
            src={selectedIssue.beforePhoto?.url}
            alt={selectedIssue.title}
          />
          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
              <span className="ticket-code">{selectedIssue.ticketCode}</span>
              <StatusBadge status={selectedIssue.status} />
              <SeverityBadge severity={selectedIssue.severity} />
            </div>
            <div
              style={{
                fontWeight: 500,
                fontSize: '0.92rem',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {selectedIssue.title}
            </div>
            <div className="fine mono" style={{ marginTop: 4 }}>
              {selectedIssue.zone} · {formatCategory(selectedIssue.category)} · {formatCoords(selectedIssue.location?.coordinates)} · {formatRelativeTime(selectedIssue.createdAt)}
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'flex-end' }}>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ padding: '2px 6px', color: '#cbd5e1' }}
              onClick={() => onSelectIssue(null)}
              aria-label="Close ticket drawer"
            >
              <X size={14} />
            </button>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                className="btn btn-sm"
                disabled={upvotingId === selectedIssue._id}
                onClick={() => onUpvote(selectedIssue._id)}
              >
                <ThumbsUp size={13} />
                <span className="mono">{selectedIssue.upvoteCount}</span>
              </button>
              <Link
                to={`/issues/${selectedIssue._id}`}
                className="btn btn-sm"
                style={{ background: '#ffffff', color: '#181c20', borderColor: '#ffffff' }}
              >
                Open Full Ledger <ArrowRight size={13} />
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
