import { useCallback, useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { Bus, CheckCheck, Clock, Flag, LocateFixed, Navigation, OctagonAlert, Play, Wrench, XCircle } from 'lucide-react';
import api from '../api/client.js';
import { Empty, PageHeader, Skeletons, StatusBadge } from '../components/ui.jsx';
import { dirLabel, errMsg, fmtTime, orderedStops } from '../utils/format.js';

export default function DriverTrip() {
  const [data, setData] = useState(null);
  const [notes, setNotes] = useState('');
  const [sharing, setSharing] = useState(false);
  const [simulating, setSimulating] = useState(false);
  const watchRef = useRef(null);
  const lastSent = useRef(0);
  const simPos = useRef(null);
  const tripRef = useRef(null);

  const load = useCallback(() => api.get('/driver/overview').then(({ data: d }) => { setData(d); setNotes(d.activeTrip?.notes || ''); }), []);
  useEffect(() => { load(); }, [load]);
  tripRef.current = data?.activeTrip;

  const run = async (fn, ok) => {
    try { const res = await fn(); if (ok) toast.success(ok); await load(); return res; } catch (e) { toast.error(errMsg(e)); }
  };

  const trip = data?.activeTrip;
  const seq = trip ? orderedStops(trip.stops, trip.direction) : [];
  const reached = trip?.stops_reached || 0;
  const next = seq[reached];

  const sendLocation = useCallback((lat, lng, speed = 0, busId = tripRef.current?.bus_id) => api.post('/driver/location', { lat, lng, speed, bus_id: busId }).catch(() => {}), []);

  // ---- real GPS sharing from the phone ----
  useEffect(() => {
    if (!sharing) return undefined;
    if (!navigator.geolocation) { toast.error('This device cannot share its location'); setSharing(false); return undefined; }
    watchRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        if (Date.now() - lastSent.current < 4000) return;
        lastSent.current = Date.now();
        sendLocation(pos.coords.latitude, pos.coords.longitude, (pos.coords.speed || 0) * 3.6, tripRef.current?.bus_id);
      },
      () => { toast.error('Location permission was denied'); setSharing(false); },
      { enableHighAccuracy: true, maximumAge: 2000, timeout: 15000 }
    );
    return () => navigator.geolocation.clearWatch(watchRef.current);
  }, [sharing, sendLocation]);

  // ---- demo mode: drive the bus along the stops so tracking can be tested on a desk ----
  useEffect(() => {
    if (!simulating) return undefined;
    const id = setInterval(async () => {
      const t = tripRef.current;
      if (!t) return;
      const stops = orderedStops(t.stops, t.direction).filter((s) => s.lat && s.lng);
      const target = stops[t.stops_reached];
      if (!target) { setSimulating(false); return; }
      if (!simPos.current) simPos.current = { lat: Number(stops[0].lat), lng: Number(stops[0].lng) };
      const dLat = Number(target.lat) - simPos.current.lat;
      const dLng = Number(target.lng) - simPos.current.lng;
      const dist = Math.hypot(dLat, dLng);
      if (dist < 0.0015) {
        await api.put(`/driver/trips/${t.id}`, { status: 'in_progress', stops_reached: t.stops_reached + 1 }).catch(() => {});
        load();
        return;
      }
      const step = 0.0035;
      simPos.current = { lat: simPos.current.lat + (dLat / dist) * Math.min(step, dist), lng: simPos.current.lng + (dLng / dist) * Math.min(step, dist) };
      sendLocation(simPos.current.lat, simPos.current.lng, 38, t.bus_id);
    }, 3000);
    return () => clearInterval(id);
  }, [simulating, sendLocation, load]);

  if (!data) return <Skeletons n={3} />;
  if (!data.bus) return <div className="card"><Empty icon={Bus} title="No bus assigned">Ask the transport office to assign a bus to your account.</Empty></div>;

  const advance = () => run(() => api.put(`/driver/trips/${trip.id}`, { status: 'in_progress', stops_reached: reached + 1 }));
  const delay = (min) => run(() => api.put(`/driver/trips/${trip.id}`, { delay_minutes: min === 0 ? 0 : trip.delay_minutes + min, notes }), min === 0 ? 'Delay cleared' : `Delay is now ${trip.delay_minutes + min} min`);
  const end = (status) => {
    if (status === 'cancelled' && !window.confirm('Cancel this trip? Every booked rider is notified.')) return;
    setSimulating(false); setSharing(false); simPos.current = null;
    return run(() => api.put(`/driver/trips/${trip.id}`, { status, notes }), status === 'completed' ? 'Trip completed' : 'Trip cancelled');
  };
  const busStatus = (current_status) => run(() => api.put('/driver/bus-status', { current_status, note: notes, bus_id: trip?.bus_id || data.buses?.[0]?.id }), 'Bus status updated');

  return (
    <>
      <PageHeader title="My trip" subtitle={`${data.bus.name} · ${data.bus.bus_number} · ${data.bus.capacity} seats`}>
        <StatusBadge status={data.bus.current_status} />
      </PageHeader>

      {data.buses?.length > 0 && (
        <div className="card driver-fleet" style={{ marginBottom: 16 }}>
          <div><h3>My assigned fleet</h3><p className="muted">Your driver profile can operate multiple university buses.</p></div>
          <div className="driver-fleet-grid">
            {data.buses.map((b) => (
              <div key={b.id} className="fleet-mini">
                <div><span className="plate">{b.bus_number}</span> <StatusBadge status={b.current_status} /></div>
                <b>{b.name}</b><small>{b.capacity} seats · {b.status}</small>
              </div>
            ))}
          </div>
        </div>
      )}

      {trip ? (
        <div className="driver-panel">
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', marginBottom: 14 }}>
              <div><h3 style={{ marginBottom: 2 }}>{trip.route_name}</h3><span className="muted">{dirLabel(trip.direction)} · left {fmtTime(trip.departure_time)}</span></div>
              {trip.delay_minutes > 0 ? <span className="badge b-amber">{trip.delay_minutes} min late</span> : <span className="badge b-green">On time</span>}
            </div>
            <ul className="timeline">
              {seq.map((s, i) => (
                <li key={s.id} className={i < reached ? 'done' : i === reached ? 'now' : i === seq.length - 1 ? 'end' : ''}>
                  <span>{s.stop_name}</span><small>{i < reached ? 'Passed' : i === reached ? 'Next stop' : ''}</small>
                </li>
              ))}
            </ul>
            <div className="big-actions" style={{ marginTop: 16 }}>
              {next ? <button className="btn btn-primary" onClick={advance}><Flag size={18} /> Reached {next.stop_name}</button> : <button className="btn btn-primary" onClick={() => end('completed')}><CheckCheck size={18} /> Complete trip</button>}
              <button className="btn btn-danger" onClick={() => end('cancelled')}><XCircle size={18} /> Cancel trip</button>
            </div>
          </div>

          <div className="grid g-2">
            <div className="card">
              <h3><Clock size={17} style={{ verticalAlign: -3 }} /> Report a delay</h3>
              <div className="big-actions">
                {[5, 10, 15, 30].map((m) => <button key={m} className="btn btn-amber" onClick={() => delay(m)}>+{m} min</button>)}
                <button className="btn btn-ghost" onClick={() => delay(0)} disabled={!trip.delay_minutes}>Clear</button>
              </div>
              <div className="field" style={{ marginTop: 12 }}><label htmlFor="dn">Note for riders (optional)</label><input id="dn" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Heavy traffic near Gabtoli" /></div>
              <p className="hint" style={{ marginTop: 8 }}>Booked riders and the transport office get an alert each time the delay grows.</p>
            </div>
            <div className="card">
              <h3><Navigation size={17} style={{ verticalAlign: -3 }} /> Live location</h3>
              <div className="driver-panel">
                <button className={`btn ${sharing ? 'btn-danger' : 'btn-primary'}`} onClick={() => { setSimulating(false); setSharing(!sharing); }}><LocateFixed size={18} />{sharing ? 'Stop sharing GPS' : 'Share my GPS'}</button>
                <button className={`btn ${simulating ? 'btn-danger' : 'btn-ghost'}`} onClick={() => { setSharing(false); simPos.current = null; setSimulating(!simulating); }}><Play size={18} />{simulating ? 'Stop demo drive' : 'Demo drive along the route'}</button>
                <p className="hint">{sharing ? 'Sharing your phone location every few seconds.' : simulating ? 'Moving the bus along the stops. Open the Live map in another tab to watch.' : 'Riders see the bus only while a location is being shared.'}</p>
              </div>
              <h3 style={{ marginTop: 18 }}><Wrench size={17} style={{ verticalAlign: -3 }} /> Bus status</h3>
              <div className="big-actions">
                <button className="btn btn-ghost" onClick={() => busStatus(trip.delay_minutes ? 'delayed' : 'on_trip')}>Running</button>
                <button className="btn btn-danger" onClick={() => busStatus('breakdown')}><OctagonAlert size={17} /> Breakdown</button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid g-main">
          <div className="card">
            <h3>Today&apos;s trips</h3>
            {data.schedules.length === 0 ? <Empty icon={Bus} title="No trips today" /> : data.schedules.map((s) => {
              const done = ['completed', 'cancelled'].includes(s.today_trip_status);
              return (
                <div key={s.id} className="sched">
                  <div className="time">{fmtTime(s.departure_time)}<small>Arrives {fmtTime(s.arrival_time)}</small></div>
                  <div><b>{s.route_name}</b><div className="muted">{dirLabel(s.direction)} · {s.booked_seats} of {data.bus.capacity} seats booked</div></div>
                  <div className="row-actions">
                    {done ? <StatusBadge status={s.today_trip_status} /> : s.status === 'cancelled' ? <StatusBadge status="cancelled" /> : <button className="btn btn-primary btn-sm" onClick={() => run(() => api.post('/driver/trips', { schedule_id: s.id }), 'Trip started')}><Play size={15} /> Start trip</button>}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="card" style={{ alignSelf: 'start' }}>
            <h3>Recent trips</h3>
            {data.recentTrips.length === 0 ? <p className="muted">Nothing yet.</p> : data.recentTrips.map((t) => (
              <div key={t.id} className="notice" style={{ padding: '10px 0' }}>
                <div style={{ flex: 1 }}><b>{t.route_name}</b><small>{t.trip_date} · {fmtTime(t.departure_time)}{t.delay_minutes ? ` · ${t.delay_minutes} min late` : ''}</small></div>
                <StatusBadge status={t.status} />
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
