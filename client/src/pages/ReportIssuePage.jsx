import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import L from 'leaflet';
import { MapContainer, TileLayer, Marker, Circle, useMapEvents, useMap } from 'react-leaflet';
import { Crosshair, Radar, Upload, AlertTriangle, CheckCircle2, Send } from 'lucide-react';
import api, { getApiErrorMessage } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useGeolocation } from '../hooks/useGeolocation';
import { useDebounce } from '../hooks/useDebounce';
import { CATEGORIES, DEFAULT_CENTER, SEVERITIES, ZONES } from '../utils/constants';
import DedupeModal from '../components/DedupeModal';

const pickerIcon = L.divIcon({
  className: 'custom-pin-wrapper',
  iconSize: [26, 26],
  iconAnchor: [13, 13],
  html: `<div class="civic-pin" style="background:#38bdf8;color:#38bdf8;box-shadow:0 0 0 3px #08090c, 0 0 18px rgba(56,189,248,0.8);">
    <span style="width:8px;height:8px;border-radius:50%;background:#08090c;display:block;"></span>
  </div>`,
});

function MapPinController({ coords, onPick }) {
  const map = useMap();

  useMapEvents({
    click(e) {
      onPick(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)));
    },
  });

  useEffect(() => {
    map.panTo([coords.lat, coords.lng]);
  }, [coords.lat, coords.lng, map]);

  return null;
}

export default function ReportIssuePage() {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const { locate, locating } = useGeolocation();

  const [coords, setCoords] = useState({ lat: DEFAULT_CENTER.lat, lng: DEFAULT_CENTER.lng });
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('streetlight');
  const [severity, setSeverity] = useState('medium');
  const [zone, setZone] = useState('Hostel Block B');
  const [addressLabel, setAddressLabel] = useState('');
  const [description, setDescription] = useState('');
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [dragOver, setDragOver] = useState(false);

  // 50m Deduplication Radar State
  const [checkingRadar, setCheckingRadar] = useState(false);
  const [nearbyMatches, setNearbyMatches] = useState([]);
  const [showDedupeModal, setShowDedupeModal] = useState(false);
  const [forceCreate, setForceCreate] = useState(false);
  const [mergingId, setMergingId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const debouncedCoords = useDebounce(coords, 350);

  // Reverse geocode via OpenStreetMap Nominatim (graceful non-blocking fallback)
  const reverseGeocode = useCallback(async (lat, lng) => {
    try {
      const resp = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`,
        { headers: { Accept: 'application/json' } }
      );
      if (!resp.ok) return;
      const data = await resp.json();
      if (data?.display_name) {
        const shortLabel = data.display_name.split(',').slice(0, 3).join(', ').trim();
        setAddressLabel((prev) => (prev ? prev : shortLabel));
      }
    } catch {
      // Rate limit or offline fallback: user types addressLabel manually
    }
  }, []);

  // Automatic 50m proximity radar scan whenever pin or category updates
  useEffect(() => {
    let active = true;
    async function scan50m() {
      setCheckingRadar(true);
      setForceCreate(false);
      try {
        const { data } = await api.post('/issues/check-nearby', {
          lat: debouncedCoords.lat,
          lng: debouncedCoords.lng,
          category,
          radiusMeters: 50,
        });
        if (!active) return;
        const matches = data.matches || [];
        setNearbyMatches(matches);
        if (matches.length > 0) {
          setShowDedupeModal(true);
        }
      } catch {
        // Ignore transient radar errors; backend still guards POST /issues
      } finally {
        if (active) setCheckingRadar(false);
      }
    }
    scan50m();
    return () => {
      active = false;
    };
  }, [debouncedCoords.lat, debouncedCoords.lng, category]);

  function handlePinChange(lat, lng) {
    setCoords({ lat, lng });
    reverseGeocode(lat, lng);
  }

  async function handleUseGps() {
    const pos = await locate();
    handlePinChange(pos.lat, pos.lng);
    if (pos.fallback) {
      showToast('GPS denied — centered on default campus coordinates.', 'warning');
    } else {
      showToast('GPS coordinates locked.');
    }
  }

  function handlePhotoSelect(file) {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      showToast('Please select a JPEG, PNG, or WebP image.', 'error');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showToast('Image must be 5 MB or smaller.', 'error');
      return;
    }
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  }

  async function handleUpvoteExisting(match) {
    if (!isAuthenticated) {
      showToast('Please sign in first to upvote an existing issue.', 'warning');
      navigate('/login');
      return;
    }
    setMergingId(match._id);
    try {
      await api.post(`/issues/${match._id}/upvote`, { mergedFromDuplicateCheck: true });
      showToast('Upvoted existing issue & prevented a duplicate report!');
      setShowDedupeModal(false);
      navigate(`/issues/${match._id}`);
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setMergingId('');
    }
  }

  async function submitTicket(overrideForce = false) {
    if (!isAuthenticated) {
      showToast('Please sign in to submit a report.', 'warning');
      navigate('/login');
      return;
    }
    if (!photoFile) {
      showToast('Please attach a "Before" evidence photo.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('title', title.trim());
      formData.append('category', category);
      formData.append('severity', severity);
      formData.append('zone', zone);
      formData.append('addressLabel', addressLabel.trim());
      formData.append('description', description.trim());
      formData.append('lat', String(coords.lat));
      formData.append('lng', String(coords.lng));
      formData.append('forceCreate', String(overrideForce || forceCreate));
      formData.append('beforePhoto', photoFile);

      const { data } = await api.post('/issues', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      showToast(`Ticket ${data.issue.ticketCode} recorded on the ledger.`);
      navigate(`/issues/${data.issue._id}`);
    } catch (err) {
      if (err.response?.status === 409 && err.response?.data?.code === 'NEARBY_DUPLICATE_FOUND') {
        setNearbyMatches(err.response.data.matches || []);
        setShowDedupeModal(true);
        return;
      }
      showToast(getApiErrorMessage(err, 'Failed to submit report.'), 'error');
    } finally {
      setSubmitting(false);
    }
  }

  function handleFormSubmit(e) {
    e.preventDefault();
    if (nearbyMatches.length > 0 && !forceCreate) {
      setShowDedupeModal(true);
      return;
    }
    submitTicket(forceCreate);
  }

  return (
    <div>
      <div className="section-heading">
        <div>
          <p className="eyebrow">GEO-PINNED INTAKE · 50M DEDUPLICATION RADAR</p>
          <h2>Report Civic or Campus Issue</h2>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => handlePinChange(13.0358, 77.597)}
            title="Jump to Hostel Block B cluster (has active tickets within 50m)"
          >
            Test 50m Cluster (Hostel Block B)
          </button>
          <button type="button" className="btn btn-sm" onClick={handleUseGps} disabled={locating}>
            <Crosshair size={14} />
            {locating ? 'Locating GPS...' : 'Use Current GPS'}
          </button>
        </div>
      </div>

      {!isAuthenticated && (
        <div className="panel" style={{ borderColor: 'var(--status-prog-border)', marginBottom: 16 }}>
          <span style={{ color: 'var(--status-prog)' }}>
            Sign in required to submit or upvote tickets. You can preview the live 50m proximity radar below.
          </span>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 18 }}>
        {/* Step 1: Map Pin Picker + 50m Radar */}
        <section className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <div>
              <p className="eyebrow" style={{ marginBottom: 2 }}>STEP 1 · PIN LOCATION</p>
              <h3 style={{ margin: 0 }}>Click map or drag marker</h3>
            </div>
            <span className="mono fine">
              {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
            </span>
          </div>

          <div
            className="map-tiles-dark"
            style={{ height: 360, borderRadius: 8, overflow: 'hidden', border: '1px solid var(--line-strong)', background: '#14171d' }}
          >
            <MapContainer
              center={[coords.lat, coords.lng]}
              zoom={17}
              style={{ width: '100%', height: '100%' }}
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
                maxZoom={19}
              />
              <MapPinController coords={coords} onPick={handlePinChange} />
              <Circle
                center={[coords.lat, coords.lng]}
                radius={50}
                pathOptions={{
                  color: nearbyMatches.length > 0 && !forceCreate ? '#e4bb6e' : '#38bdf8',
                  fillColor: nearbyMatches.length > 0 && !forceCreate ? '#e4bb6e' : '#38bdf8',
                  fillOpacity: 0.14,
                  weight: 1.5,
                  dashArray: '4 4',
                }}
              />
              <Marker
                position={[coords.lat, coords.lng]}
                icon={pickerIcon}
                draggable
                eventHandlers={{
                  dragend(e) {
                    const pos = e.target.getLatLng();
                    handlePinChange(Number(pos.lat.toFixed(6)), Number(pos.lng.toFixed(6)));
                  },
                }}
              />
            </MapContainer>
          </div>

          {/* 50m Radar Live Status Banner */}
          <div
            className="panel"
            style={{
              padding: 12,
              background: 'var(--gray)',
              borderColor:
                nearbyMatches.length > 0 && !forceCreate
                  ? 'var(--status-prog-border)'
                  : 'var(--status-resolved-border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              {checkingRadar ? (
                <Radar size={18} style={{ color: 'var(--status-ack)' }} />
              ) : nearbyMatches.length > 0 ? (
                <AlertTriangle size={18} style={{ color: 'var(--status-prog)' }} />
              ) : (
                <CheckCircle2 size={18} style={{ color: 'var(--status-resolved)' }} />
              )}
              <div>
                <div style={{ fontSize: '0.84rem', fontWeight: 500 }}>
                  {checkingRadar
                    ? 'Scanning 50m radius via $geoNear...'
                    : nearbyMatches.length > 0
                      ? `${nearbyMatches.length} active issue(s) found within 50m`
                      : 'Clear — no active duplicates within 50m'}
                </div>
                {forceCreate && nearbyMatches.length > 0 && (
                  <div className="fine" style={{ color: 'var(--status-prog)' }}>
                    Distinct issue override active (`forceCreate=true`)
                  </div>
                )}
              </div>
            </div>
            {nearbyMatches.length > 0 && (
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setShowDedupeModal(true)}
              >
                Review ({nearbyMatches.length})
              </button>
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div className="field" style={{ marginBottom: 0 }}>
              <label htmlFor="lat-input">Latitude</label>
              <input
                id="lat-input"
                type="number"
                step="0.00001"
                value={coords.lat}
                onChange={(e) => setCoords((c) => ({ ...c, lat: Number(e.target.value) }))}
              />
            </div>
            <div className="field" style={{ marginBottom: 0 }}>
              <label htmlFor="lng-input">Longitude</label>
              <input
                id="lng-input"
                type="number"
                step="0.00001"
                value={coords.lng}
                onChange={(e) => setCoords((c) => ({ ...c, lng: Number(e.target.value) }))}
              />
            </div>
          </div>
        </section>

        {/* Step 2: Issue Details + Before Photo */}
        <section className="panel">
          <p className="eyebrow" style={{ marginBottom: 2 }}>STEP 2 · ISSUE DETAILS &amp; EVIDENCE</p>
          <h3 style={{ marginBottom: 16 }}>Document the issue</h3>

          <form onSubmit={handleFormSubmit}>
            <div className="field">
              <label htmlFor="issue-title">Issue Title</label>
              <input
                id="issue-title"
                type="text"
                required
                minLength={5}
                maxLength={120}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Broken streetlight pole #14 outside Hostel Block B"
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="field">
                <label htmlFor="issue-category">Category</label>
                <select
                  id="issue-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label htmlFor="issue-severity">Severity</label>
                <select
                  id="issue-severity"
                  value={severity}
                  onChange={(e) => setSeverity(e.target.value)}
                >
                  {SEVERITIES.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="field">
                <label htmlFor="issue-zone">Zone / Block</label>
                <select
                  id="issue-zone"
                  value={zone}
                  onChange={(e) => setZone(e.target.value)}
                >
                  {ZONES.map((z) => (
                    <option key={z} value={z}>
                      {z}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label htmlFor="issue-address">Address / Landmark</label>
                <input
                  id="issue-address"
                  type="text"
                  required
                  maxLength={240}
                  value={addressLabel}
                  onChange={(e) => setAddressLabel(e.target.value)}
                  placeholder="Building, pole #, or cross street"
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="issue-desc">Description</label>
              <textarea
                id="issue-desc"
                required
                minLength={10}
                maxLength={1500}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe exact impact, safety hazard, and visibility..."
              />
            </div>

            <div className="field">
              <label htmlFor="before-photo-input">Mandatory &ldquo;Before&rdquo; Photo</label>
              <label
                htmlFor="before-photo-input"
                className={`dropzone ${dragOver ? 'drag-over' : ''}`}
                style={{ display: 'block', margin: 0 }}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOver(false);
                  handlePhotoSelect(e.dataTransfer.files?.[0]);
                }}
              >
                {photoPreview ? (
                  <img
                    src={photoPreview}
                    alt="Before evidence preview"
                    style={{ maxHeight: 190, width: '100%', objectFit: 'cover', borderRadius: 4 }}
                  />
                ) : (
                  <div style={{ padding: '14px 0' }}>
                    <Upload size={20} style={{ color: 'var(--muted)', marginBottom: 6 }} />
                    <div style={{ fontSize: '0.84rem' }}>
                      Drag &amp; drop photo here or click to browse (JPG/PNG/WebP, max 5MB)
                    </div>
                  </div>
                )}
                <input
                  id="before-photo-input"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  style={{ display: 'none' }}
                  onChange={(e) => handlePhotoSelect(e.target.files?.[0])}
                />
              </label>
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', padding: '12px 16px' }}
              disabled={submitting}
            >
              <Send size={15} />
              {submitting ? 'Submitting to Ledger...' : 'Submit Issue to Ledger'}
            </button>
          </form>
        </section>
      </div>

      <DedupeModal
        matches={showDedupeModal ? nearbyMatches : []}
        onUpvoteExisting={handleUpvoteExisting}
        onContinueNew={() => {
          setForceCreate(true);
          setShowDedupeModal(false);
          showToast('Marked as distinct issue. Complete the form to submit.', 'warning');
        }}
        onClose={() => setShowDedupeModal(false)}
        busyId={mergingId}
      />
    </div>
  );
}
