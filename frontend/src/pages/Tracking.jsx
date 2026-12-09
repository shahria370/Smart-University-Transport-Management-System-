import { useEffect, useMemo, useState } from 'react';
import { CircleMarker, MapContainer, Marker, Polyline, Popup, TileLayer, Tooltip, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Gauge, Phone, Radar, TimerReset, MapPin } from 'lucide-react';
import api from '../api/client.js';
import usePolling from '../hooks/usePolling.js';
import { PageHeader, StatusBadge } from '../components/ui.jsx';
import { dirLabel, fmtTime, orderedStops } from '../utils/format.js';
import DIUTransportMap, { DEFAULT_LOCATIONS } from '../components/DIUTransportMap.jsx';

const COLORS = { on_trip: '#12a36b', delayed: '#e8a000', breakdown: '#e5484d', idle: '#5f7189' };
const icon = (status) => L.divIcon({ className: 'bus-pin', html: `<div class="pin" style="--c:${COLORS[status] || COLORS.idle}"><span>🚌</span></div>`, iconSize: [40, 40], iconAnchor: [20, 36], popupAnchor: [0, -34] });

function FlyTo({ target }) {
  const map = useMap();
  useEffect(() => { if (target) map.flyTo(target, 14, { duration: 0.8 }); }, [target?.[0], target?.[1]]); // eslint-disable-line
  return null;
}

export default function Tracking() {
  const [buses, setBuses] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [route, setRoute] = useState(null);
  const [focus, setFocus] = useState(null);
  const [updated, setUpdated] = useState(null);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [locationId, setLocationId] = useState('diu');

  usePolling(async () => {
    const { data } = await api.get('/tracking');
    setBuses(data.buses);
    setUpdated(new Date());
  }, 5000);

  const visibleBuses = useMemo(() => (buses || []).filter(b => { const q = query.trim().toLowerCase(); const matchesQ = !q || `${b.bus_number} ${b.name} ${b.route_name || ''} ${b.driver_name || ''}`.toLowerCase().includes(q); const matchesStatus = statusFilter === 'all' || b.current_status === statusFilter; return matchesQ && matchesStatus; }), [buses, query, statusFilter]);
  const selected = buses?.find((b) => b.id === selectedId);
  useEffect(() => {
    if (selected?.route_id) api.get(`/routes/${selected.route_id}`).then(({ data }) => setRoute(data.route)); else setRoute(null);
  }, [selected?.route_id]); // eslint-disable-line

  const stops = useMemo(() => orderedStops(route?.stops, selected?.direction).filter((s) => s.lat && s.lng), [route, selected?.direction]);
  const center = buses?.length ? [buses[0].lat, buses[0].lng] : [23.8, 90.36];
  const pick = (b) => { setSelectedId(b.id); setFocus([b.lat, b.lng]); };

  return (
    <>
      <PageHeader title="Live Bangladesh bus map" subtitle="Positions refresh every 5 seconds. Drivers can share real GPS or run the built-in demo drive to test live movement.">
        <span className="chip" style={{ background: 'var(--surface)', color: 'var(--text)', borderColor: 'var(--line)' }}><span className="live-dot" /> {updated ? `Updated ${updated.toLocaleTimeString()}` : 'Connecting…'}</span>
      </PageHeader>
      <div className="dashboard-status"><span><b>Live tracking:</b> select any bus on the left to center the Bangladesh map. Click a stop or route marker for details.</span><span className="badge b-green">5 sec refresh</span></div>
      <div className="track">
          <div className="track-list">
            <div className="track-filters">
              <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search bus, route, driver…" aria-label="Search live buses" />
              <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} aria-label="Filter bus status"><option value="all">All statuses</option><option value="on_trip">On trip</option><option value="delayed">Delayed</option><option value="idle">Idle</option><option value="breakdown">Breakdown</option></select>
            </div>
            {visibleBuses.map((b) => {
              const stale = b.seconds_ago == null || b.seconds_ago > 120;
              return (
                <button key={b.id} className={`track-item${selectedId === b.id ? ' on' : ''}`} onClick={() => pick(b)}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}><span className="plate">{b.bus_number}</span><StatusBadge status={b.current_status} /></div>
                  <div><b>{b.route_name || 'Not on a trip'}</b>{b.direction && <span className="muted"> · {dirLabel(b.direction)}</span>}</div>
                  <div className="muted" style={{ display: 'flex', gap: 14, flexWrap: 'wrap', fontSize: 13 }}>
                    {b.trip_id && <span><Gauge size={13} style={{ verticalAlign: -2 }} /> {Math.round(b.speed)} km/h</span>}
                    {b.delay_minutes > 0 && <span style={{ color: '#a86b00' }}><TimerReset size={13} style={{ verticalAlign: -2 }} /> {b.delay_minutes} min late</span>}
                    <span>{b.trip_id && !stale ? <><span className="live-dot" style={{ width: 8, height: 8 }} /> live</> : 'last seen ' + (b.seconds_ago == null ? 'never' : b.seconds_ago < 3600 ? `${Math.max(1, Math.round(b.seconds_ago / 60))} min ago` : 'hours ago')}</span>
                  </div>
                  {b.trip_id && <div className="hint">{b.stops_reached} of {b.stop_count} stops reached</div>}
                </button>
              );
            })}
          </div>
          <div className="map-box">
            <MapContainer center={center} zoom={12} scrollWheelZoom style={{ height: '100%', width: '100%' }}>
              <TileLayer attribution='&copy; OpenStreetMap contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
              <FlyTo target={focus} />
              {stops.length > 1 && <Polyline positions={stops.map((s) => [s.lat, s.lng])} pathOptions={{ color: '#12a36b', weight: 5, opacity: 0.7, dashArray: '2 10', lineCap: 'round' }} />}
              {stops.map((s, i) => (
                <CircleMarker key={s.id} center={[s.lat, s.lng]} radius={7} pathOptions={{ color: '#0c1b2e', weight: 3, fillColor: i < (selected?.stops_reached || 0) ? '#12a36b' : '#fff', fillOpacity: 1 }}>
                  <Tooltip direction="top" offset={[0, -6]}>{s.stop_name}</Tooltip>
                </CircleMarker>
              ))}
              {(buses || []).map((b) => (
                <Marker key={b.id} position={[b.lat, b.lng]} icon={icon(b.current_status)} eventHandlers={{ click: () => setSelectedId(b.id) }}>
                  <Popup>
                    <b>{b.bus_number} · {b.name}</b><br />
                    {b.route_name ? <>{b.route_name}<br />Departs {fmtTime(b.departure_time)}</> : 'Not on a trip'}<br />
                    {b.driver_name && <>Driver: {b.driver_name} {b.driver_phone && <a href={`tel:${b.driver_phone}`}><Phone size={12} /></a>}</>}
                  </Popup>
                </Marker>
              ))}
            </MapContainer>
          </div>
        </div>

      <div className="card" style={{ marginTop: 16 }}>
        <div className="page-head" style={{ margin: 0, alignItems: 'center' }}>
          <div>
            <h2 style={{ fontSize: 22 }}>DIU pickup & drop-off locations</h2>
            <p>Select a location from the list or click a map marker. The selected point can be opened directly in Google Maps.</p>
          </div>
          <div className="field" style={{ minWidth: 250 }}>
            <label htmlFor="tracking-location">Select location</label>
            <select id="tracking-location" value={locationId} onChange={(e) => setLocationId(e.target.value)}>
              {DEFAULT_LOCATIONS.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </div>
        </div>
        <div className="location-list">
          {DEFAULT_LOCATIONS.map((l) => (
            <button key={l.id} className={`location-chip${locationId === l.id ? ' active' : ''}`} onClick={() => setLocationId(l.id)}>
              <MapPin size={14} style={{ verticalAlign: -2 }} /> {l.short}
            </button>
          ))}
        </div>
        <DIUTransportMap selectedId={locationId} onSelect={setLocationId} buses={buses || []} height={430} title="Interactive DIU transport map" />
      </div>
    </>
  );
}
