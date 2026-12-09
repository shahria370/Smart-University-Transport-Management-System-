import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Armchair, CalendarClock, Pencil, Plus, Trash2 } from 'lucide-react';
import api from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Empty, Modal, PageHeader, Skeletons, StatusBadge } from '../components/ui.jsx';
import { DAYS, dirLabel, errMsg, fmtTime, toISO } from '../utils/format.js';

const blank = { bus_id: '', route_id: '', direction: 'to_campus', departure_time: '07:00', arrival_time: '08:00', days_of_week: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu'], status: 'scheduled', note: '' };

export default function Schedules() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user.role === 'admin';
  const isRider = user.role === 'student';
  const [date, setDate] = useState(toISO());
  const [routeId, setRouteId] = useState('');
  const [rows, setRows] = useState(null);
  const [routes, setRoutes] = useState([]);
  const [buses, setBuses] = useState([]);
  const [edit, setEdit] = useState(null);

  const load = () => {
    const params = { date };
    if (routeId) params.route_id = routeId;
    if (user.role === 'driver') params.mine = 1;
    return api.get('/schedules', { params }).then(({ data }) => setRows(data.schedules));
  };
  useEffect(() => { load(); }, [date, routeId]); // eslint-disable-line
  useEffect(() => {
    api.get('/routes').then(({ data }) => setRoutes(data.routes));
    if (isAdmin) api.get('/buses').then(({ data }) => setBuses(data.buses));
  }, [isAdmin]);

  const set = (k) => (e) => setEdit({ ...edit, [k]: e.target.value });
  const toggleDay = (d) => setEdit({ ...edit, days_of_week: edit.days_of_week.includes(d) ? edit.days_of_week.filter((x) => x !== d) : [...edit.days_of_week, d] });
  const save = async () => {
    try {
      if (edit.id) await api.put(`/schedules/${edit.id}`, edit); else await api.post('/schedules', edit);
      toast.success('Schedule saved');
      setEdit(null);
      load();
    } catch (e) { toast.error(errMsg(e)); }
  };
  const remove = async (s) => {
    if (!window.confirm('Remove this schedule and its bookings?')) return;
    try { await api.delete(`/schedules/${s.id}`); toast.success('Schedule removed'); load(); } catch (e) { toast.error(errMsg(e)); }
  };
  const openEdit = (s) => setEdit({ ...s, departure_time: s.departure_time.slice(0, 5), arrival_time: s.arrival_time.slice(0, 5), days_of_week: s.days_of_week.split(','), note: s.note || '' });

  return (
    <>
      <PageHeader title="Schedules" subtitle="Bus, route, operating time and free seats for the day you choose.">
        {isAdmin && <button className="btn btn-primary" onClick={() => setEdit(blank)}><Plus size={18} /> Add schedule</button>}
      </PageHeader>
      <div className="toolbar">
        <div className="field"><label htmlFor="sd">Date</label><input id="sd" type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} /></div>
        <div className="field"><label htmlFor="sr">Route</label>
          <select id="sr" value={routeId} onChange={(e) => setRouteId(e.target.value)}><option value="">All routes</option>{routes.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select></div>
      </div>
      <div className="card">
        {!rows ? <Skeletons n={3} /> : rows.length === 0 ? <Empty icon={CalendarClock} title="No buses run on this day">Try another date or route.</Empty> : rows.map((s) => {
          const pct = Math.max(0, Math.min(100, (s.available_seats / s.capacity) * 100));
          return (
            <div key={s.id} className="sched">
              <div className="time">{fmtTime(s.departure_time)}<small>Arrives {fmtTime(s.arrival_time)}</small></div>
              <div>
                <b>{s.route_name}</b> <span className="badge b-blue" style={{ marginLeft: 6 }}>{dirLabel(s.direction)}</span>
                <div className="muted">{s.bus_number} · {s.bus_name}{s.driver_name ? ` · Driver ${s.driver_name}` : ''}</div>
                <div className="muted" style={{ fontSize: 13 }}>Runs {s.days_of_week.split(',').join(', ')}{s.note ? ` · ${s.note}` : ''}</div>
                <div className="seatbar" aria-hidden="true"><i style={{ width: `${pct}%` }} /></div>
                <span className="hint">{s.available_seats} of {s.capacity} seats free</span>
              </div>
              <div className="row-actions" style={{ flexWrap: 'wrap' }}>
                <StatusBadge status={s.status} />
                {isRider && s.status !== 'cancelled' && (
                  <button className="btn btn-primary btn-sm" onClick={() => navigate(`/book?schedule=${s.id}&date=${date}`)}><Armchair size={15} /> Book</button>
                )}
                {isAdmin && (<>
                  <button className="btn btn-ghost btn-sm btn-icon" onClick={() => openEdit(s)} aria-label="Edit"><Pencil size={15} /></button>
                  <button className="btn btn-danger btn-sm btn-icon" onClick={() => remove(s)} aria-label="Remove"><Trash2 size={15} /></button>
                </>)}
              </div>
            </div>
          );
        })}
      </div>
      <Modal open={!!edit} title={edit?.id ? 'Edit schedule' : 'Add schedule'} onClose={() => setEdit(null)}
        footer={<><button className="btn btn-ghost" onClick={() => setEdit(null)}>Cancel</button><button className="btn btn-primary" onClick={save}>Save schedule</button></>}>
        {edit && (
          <div className="form-grid">
            <div className="field"><label htmlFor="eb">Bus</label><select id="eb" value={edit.bus_id} onChange={set('bus_id')}><option value="">Choose bus</option>{buses.map((b) => <option key={b.id} value={b.id}>{b.bus_number} · {b.name}</option>)}</select></div>
            <div className="field"><label htmlFor="er">Route</label><select id="er" value={edit.route_id} onChange={set('route_id')}><option value="">Choose route</option>{routes.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select></div>
            <div className="field"><label htmlFor="ed">Direction</label><select id="ed" value={edit.direction} onChange={set('direction')}><option value="to_campus">To campus</option><option value="from_campus">From campus</option></select></div>
            <div className="field"><label htmlFor="es">Status</label><select id="es" value={edit.status} onChange={set('status')}><option value="scheduled">Scheduled</option><option value="delayed">Delayed</option><option value="cancelled">Cancelled</option></select></div>
            <div className="field"><label htmlFor="et">Departure</label><input id="et" type="time" value={edit.departure_time} onChange={set('departure_time')} /></div>
            <div className="field"><label htmlFor="ea">Arrival</label><input id="ea" type="time" value={edit.arrival_time} onChange={set('arrival_time')} /></div>
            <div className="field full"><label>Operating days</label>
              <div className="days">{DAYS.map((d) => (<label key={d}><input type="checkbox" checked={edit.days_of_week.includes(d)} onChange={() => toggleDay(d)} /><span>{d}</span></label>))}</div></div>
            <div className="field full"><label htmlFor="en">Note for riders (sent to booked riders when status or time changes)</label><input id="en" value={edit.note} onChange={set('note')} placeholder="Roadwork near Gabtoli, leaving 15 min late" /></div>
          </div>
        )}
      </Modal>
    </>
  );
}
