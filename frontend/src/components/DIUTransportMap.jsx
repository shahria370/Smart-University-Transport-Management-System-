import { useEffect, useMemo } from 'react';
import { CircleMarker, MapContainer, Marker, Polyline, Popup, TileLayer, Tooltip, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { ExternalLink, MapPin } from 'lucide-react';

const DEFAULT_LOCATIONS = [
  { id: 'diu', name: 'DIU Permanent Campus', short: 'DIU Campus', lat: 23.8770, lng: 90.3200, type: 'Campus' },
  { id: 'ashulia', name: 'Ashulia', short: 'Ashulia', lat: 23.8840, lng: 90.3290, type: 'Pickup' },
  { id: 'birulia', name: 'Birulia', short: 'Birulia', lat: 23.8820, lng: 90.3500, type: 'Pickup' },
  { id: 'aminbazar', name: 'Aminbazar', short: 'Aminbazar', lat: 23.7899, lng: 90.3277, type: 'Pickup' },
  { id: 'gabtoli', name: 'Gabtoli', short: 'Gabtoli', lat: 23.7794, lng: 90.3436, type: 'Pickup' },
  { id: 'technical', name: 'Technical', short: 'Technical', lat: 23.7830, lng: 90.3540, type: 'Pickup' },
  { id: 'mirpur1', name: 'Mirpur 1', short: 'Mirpur 1', lat: 23.7956, lng: 90.3537, type: 'Pickup' },
  { id: 'mirpur10', name: 'Mirpur 10', short: 'Mirpur 10', lat: 23.8069, lng: 90.3685, type: 'Pickup' },
  { id: 'dhanmondi27', name: 'Dhanmondi 27', short: 'Dhanmondi 27', lat: 23.7561, lng: 90.3732, type: 'Pickup' },
  { id: 'asadgate', name: 'Asad Gate', short: 'Asad Gate', lat: 23.7625, lng: 90.3718, type: 'Pickup' },
  { id: 'mohammadpur', name: 'Mohammadpur', short: 'Mohammadpur', lat: 23.7585, lng: 90.3620, type: 'Pickup' },
  { id: 'shyamoli', name: 'Shyamoli', short: 'Shyamoli', lat: 23.7730, lng: 90.3655, type: 'Pickup' },
  { id: 'uttara', name: 'Uttara Jashimuddin', short: 'Uttara', lat: 23.8645, lng: 90.4001, type: 'Pickup' },
  { id: 'housebuilding', name: 'Uttara House Building', short: 'House Building', lat: 23.8759, lng: 90.3900, type: 'Pickup' },
  { id: 'abdullahpur', name: 'Abdullahpur', short: 'Abdullahpur', lat: 23.8800, lng: 90.3800, type: 'Pickup' },
];

function FitToPoints({ points, selected }) {
  const map = useMap();
  useEffect(() => {
    if (selected) {
      map.flyTo(selected, 14, { duration: 0.55 });
    } else if (points.length > 1) {
      map.fitBounds(points, { padding: [28, 28] });
    }
  }, [map, selected?.[0], selected?.[1], points.length]);
  return null;
}

function pin(color = '#0ea5e9') {
  return L.divIcon({
    className: 'sutms-map-pin',
    html: `<div style="width:30px;height:30px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:${color};border:3px solid #fff;box-shadow:0 4px 12px rgba(12,27,46,.28)"><span style="display:block;transform:rotate(45deg);text-align:center;line-height:24px;font-size:14px">📍</span></div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 28],
  });
}

export default function DIUTransportMap({
  locations = DEFAULT_LOCATIONS,
  selectedId = '',
  onSelect,
  routeStops = [],
  buses = [],
  height = 420,
  compact = false,
  title = 'DIU transport locations',
}) {
  const selectedLocation = locations.find((l) => String(l.id) === String(selectedId));
  const stopPoints = useMemo(
    () => routeStops.filter((s) => Number.isFinite(Number(s.lat)) && Number.isFinite(Number(s.lng))),
    [routeStops]
  );
  const routeLine = stopPoints.map((s) => [Number(s.lat), Number(s.lng)]);
  const locationPoints = locations.map((l) => [Number(l.lat), Number(l.lng)]);
  const points = [...locationPoints, ...routeLine];
  const center = selectedLocation ? [selectedLocation.lat, selectedLocation.lng] : [23.82, 90.35];

  return (
    <div className={`diu-map-card${compact ? ' compact' : ''}`}>
      {title && (
        <div className="diu-map-head">
          <div>
            <b>{title}</b>
            <small>Click a marker to select the location and open it in Google Maps.</small>
          </div>
          <span className="badge b-blue">{locations.length} locations</span>
        </div>
      )}
      <div className="diu-map-wrap" style={{ height }}>
        <MapContainer center={center} zoom={11} scrollWheelZoom style={{ height: '100%', width: '100%' }}>
          <TileLayer
            attribution="&copy; OpenStreetMap contributors"
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <FitToPoints points={points} selected={selectedLocation ? [selectedLocation.lat, selectedLocation.lng] : null} />

          {routeLine.length > 1 && (
            <Polyline positions={routeLine} pathOptions={{ color: '#0ea5e9', weight: 5, opacity: 0.8 }} />
          )}

          {locations.map((location) => {
            const color = location.id === 'diu' ? '#12a36b' : '#0ea5e9';
            return (
              <Marker
                key={location.id}
                position={[location.lat, location.lng]}
                icon={pin(color)}
                eventHandlers={{ click: () => onSelect?.(location.id) }}
              >
                <Tooltip direction="top">{location.name}</Tooltip>
                <Popup>
                  <b>{location.name}</b><br />
                  <span>{location.type}</span><br />
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${location.lat},${location.lng}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Open in Google Maps <ExternalLink size={12} style={{ verticalAlign: -2 }} />
                  </a>
                </Popup>
              </Marker>
            );
          })}

          {stopPoints.map((stop, i) => (
            <CircleMarker
              key={`stop-${stop.id || i}`}
              center={[Number(stop.lat), Number(stop.lng)]}
              radius={7}
              pathOptions={{
                color: '#0c1b2e',
                weight: 2,
                fillColor: '#ffb81c',
                fillOpacity: 1,
              }}
              eventHandlers={{
                click: () => {
                  const match = locations.find(
                    (l) => Math.abs(l.lat - Number(stop.lat)) < 0.002 && Math.abs(l.lng - Number(stop.lng)) < 0.002
                  );
                  if (match) onSelect?.(match.id);
                },
              }}
            >
              <Tooltip>{stop.stop_name}</Tooltip>
              <Popup>
                <b>{stop.stop_name}</b><br />
                Route stop {i + 1}
              </Popup>
            </CircleMarker>
          ))}

          {buses
            .filter((b) => Number.isFinite(Number(b.lat)) && Number.isFinite(Number(b.lng)))
            .map((bus) => (
              <CircleMarker
                key={`bus-${bus.id}`}
                center={[Number(bus.lat), Number(bus.lng)]}
                radius={10}
                pathOptions={{
                  color: '#fff',
                  weight: 3,
                  fillColor: bus.current_status === 'breakdown' ? '#e5484d' : bus.current_status === 'delayed' ? '#ffb81c' : '#12a36b',
                  fillOpacity: 1,
                }}
              >
                <Tooltip>{bus.bus_number} · {bus.current_status}</Tooltip>
                <Popup>
                  <b>{bus.bus_number}</b><br />
                  {bus.route_name || 'No active route'}<br />
                  {bus.driver_name ? `Driver: ${bus.driver_name}` : 'Driver not assigned'}
                </Popup>
              </CircleMarker>
            ))}
        </MapContainer>
      </div>
    </div>
  );
}

export { DEFAULT_LOCATIONS };
