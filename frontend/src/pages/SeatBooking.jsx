import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Armchair, CalendarClock, CheckCircle2 } from 'lucide-react';
import api from '../api/client.js';
import { Empty, PageHeader, SeatMap, Skeletons, StatusBadge } from '../components/ui.jsx';
import DIUTransportMap, { DEFAULT_LOCATIONS } from '../components/DIUTransportMap.jsx';
import { addDays, dirLabel, errMsg, fmtTime, orderedStops, toISO } from '../utils/format.js';

export default function SeatBooking() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const today = toISO();
  const [date, setDate] = useState(params.get('date') || today);
  const [routes, setRoutes] = useState([]);
  const [routeId, setRouteId] = useState('');
  const [schedules, setSchedules] = useState(null);
  const [scheduleId, setScheduleId] = useState(params.get('schedule') ? Number(params.get('schedule')) : null);
  const [seatInfo, setSeatInfo] = useState(null);
  const [seat, setSeat] = useState(null);
  const [pickup, setPickup] = useState('');
  const [dropoff, setDropoff] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => { api.get('/routes').then(({ data }) => setRoutes(data.routes)); }, []);
  useEffect(() => {
    setSchedules(null);
    api.get('/schedules', { params: { date, ...(routeId ? { route_id: routeId } : {}) } }).then(({ data }) => setSchedules(data.schedules));
  }, [date, routeId]);

  const chosen = useMemo(() => schedules?.find((s) => s.id === scheduleId), [schedules, scheduleId]);
  const route = useMemo(() => routes.find((r) => r.id === chosen?.route_id), [routes, chosen]);
  const stops = useMemo(() => orderedStops(route?.stops, chosen?.direction), [route, chosen]);
  const selectedMapLocation = useMemo(() => {
    const selectedStop = stops.find((s) => String(s.id) === String(pickup));
    if (!selectedStop) return '';
    return DEFAULT_LOCATIONS.find((l) => l.name.toLowerCase() === selectedStop.stop_name.toLowerCase() || l.short.toLowerCase() === selectedStop.stop_name.toLowerCase())?.id || '';
  }, [stops, pickup]);

  const loadSeats = () => {
    if (!scheduleId) return;
    api.get(`/schedules/${scheduleId}/seats`, { params: { date } }).then(({ data }) => setSeatInfo(data)).catch((e) => toast.error(errMsg(e)));
  };
  useEffect(() => {
    setSeat(null);
    setSeatInfo(null);
    loadSeats();
  }, [scheduleId, date]); // eslint-disable-line
  useEffect(() => {
    if (stops.length >= 2) { setPickup(stops[0].id); setDropoff(stops[stops.length - 1].id); }
  }, [stops]);

  const confirm = async () => {
    setBusy(true);
    try {
      await api.post('/bookings', { schedule_id: scheduleId, travel_date: date, seat_number: seat, pickup_stop_id: Number(pickup), dropoff_stop_id: Number(dropoff) });
      toast.success(`Seat ${seat} booked`);
      navigate('/my-bookings');
    } catch (e) {
      toast.error(errMsg(e));
      loadSeats();
      setSeat(null);
    } finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader title="Book a seat" subtitle="Choose the day, the bus, then tap a free seat. You can change or cancel later." />
      <div className="toolbar">
        <div className="field"><label htmlFor="bd">Travel date</label><input id="bd" type="date" min={today} max={addDays(today, 14)} value={date} onChange={(e) => e.target.value && (setDate(e.target.value), setScheduleId(null))} /></div>
        <div className="field"><label htmlFor="br">Route</label>
          <select id="br" value={routeId} onChange={(e) => { setRouteId(e.target.value); setScheduleId(null); }}><option value="">All routes</option>{routes.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select></div>
      </div>

      <div className="grid g-main">
        <div className="card">
          <h3>1. Pick a trip</h3>
          {!schedules ? <Skeletons n={3} /> : schedules.length === 0 ? <Empty icon={CalendarClock} title="No buses run on this day">Pick another date.</Empty> : schedules.map((s) => {
            const full = s.available_seats <= 0;
            const blocked = s.status === 'cancelled' || s.bus_status !== 'active' || full || (date === today && s.departure_time.slice(0, 5) <= new Date().toTimeString().slice(0, 5));
            return (
              <button key={s.id} disabled={blocked} onClick={() => setScheduleId(s.id)} className="sched" aria-pressed={scheduleId === s.id}
                style={{ width: '100%', textAlign: 'left', background: scheduleId === s.id ? 'color-mix(in srgb, var(--green) 9%, transparent)' : 'none', border: 0, borderBottom: '1px solid var(--line)', padding: '14px 8px', opacity: blocked ? 0.5 : 1, borderRadius: scheduleId === s.id ? 12 : 0 }}>
                <div className="time">{fmtTime(s.departure_time)}<small>{dirLabel(s.direction)}</small></div>
                <div><b>{s.route_name}</b><div className="muted">{s.bus_number} · {s.bus_name}</div></div>
                <div style={{ textAlign: 'right' }}>{s.status !== 'scheduled' || s.bus_status !== 'active' ? <StatusBadge status={s.status !== 'scheduled' ? s.status : s.bus_status} /> : full ? <span className="badge b-red">Full</span> : <span className="badge b-green">{s.available_seats} free</span>}</div>
              </button>
            );
          })}
        </div>

        <div className="card" style={{ alignSelf: 'start' }}>
          <h3>2. Choose your seat</h3>
          {!chosen ? <Empty icon={Armchair} title="Pick a trip first">The seat map appears here.</Empty> : !seatInfo ? <Skeletons n={1} /> : (
            <>
              <SeatMap capacity={seatInfo.capacity} taken={seatInfo.taken} selected={seat} onSelect={setSeat} />
              <div className="form-grid" style={{ marginTop: 18 }}>
                <div className="field"><label htmlFor="pk">Pick-up stop</label><select id="pk" value={pickup} onChange={(e) => setPickup(e.target.value)}>{stops.map((s) => <option key={s.id} value={s.id}>{s.stop_name}</option>)}</select></div>
                <div className="field"><label htmlFor="dp">Drop-off stop</label><select id="dp" value={dropoff} onChange={(e) => setDropoff(e.target.value)}>{stops.map((s) => <option key={s.id} value={s.id}>{s.stop_name}</option>)}</select></div>
              </div>
              <div style={{ marginTop: 18 }}>
                <DIUTransportMap
                  routeStops={stops}
                  selectedId={selectedMapLocation}
                  compact
                  height={300}
                  title="Pickup & drop-off map"
                />
              </div>
              <button className="btn btn-primary btn-block" style={{ marginTop: 16 }} disabled={!seat || busy || String(pickup) === String(dropoff)} onClick={confirm}>
                <CheckCircle2 size={18} />{seat ? `Confirm seat ${seat}` : 'Tap a free seat'}
              </button>
              {String(pickup) === String(dropoff) && <p className="hint" style={{ marginTop: 8 }}>Choose different pick-up and drop-off stops.</p>}
            </>
          )}
        </div>
      </div>
    </>
  );
}
