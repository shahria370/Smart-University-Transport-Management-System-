import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { ArrowRight, Pencil, Ticket, X } from 'lucide-react';
import api from '../api/client.js';
import { Empty, Modal, PageHeader, SeatMap, Skeletons } from '../components/ui.jsx';
import { addDays, dirLabel, errMsg, fmtDate, fmtTime, orderedStops, toISO } from '../utils/format.js';

function Pass({ b, onEdit, onCancel }) {
  const live = b.status === 'confirmed' && b.travel_date >= toISO();
  return (
    <article className={`pass${b.status === 'cancelled' ? ' cancelled' : ''}`}>
      <div className="pass-main">
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
          <b style={{ fontFamily: 'var(--font-display)', fontSize: 18 }}>{b.route_name}</b>
          {b.status === 'cancelled' ? <span className="badge b-red">cancelled</span> : b.schedule_status !== 'scheduled' ? <span className="badge b-amber">trip {b.schedule_status}</span> : null}
        </div>
        <div className="stops"><span>{b.pickup_name || '—'}</span><i /><ArrowRight size={16} /><i /><span>{b.dropoff_name || '—'}</span></div>
        <div className="muted">{fmtDate(b.travel_date)} · {fmtTime(b.departure_time)} · {dirLabel(b.direction)} · {b.bus_number} {b.bus_name}</div>
        {live && (
          <div className="pass-actions">
            <button className="btn btn-ghost btn-sm" onClick={() => onEdit(b)}><Pencil size={14} /> Change</button>
            <button className="btn btn-danger btn-sm" onClick={() => onCancel(b)}><X size={14} /> Cancel</button>
          </div>
        )}
      </div>
      <div className="pass-stub"><small>SEAT</small><b>{b.seat_number}</b></div>
    </article>
  );
}

export default function MyBookings() {
  const [rows, setRows] = useState(null);
  const [tab, setTab] = useState('upcoming');
  const [edit, setEdit] = useState(null);
  const [route, setRoute] = useState(null);
  const [seatInfo, setSeatInfo] = useState(null);

  const load = () => api.get('/bookings/my').then(({ data }) => setRows(data.bookings));
  useEffect(() => { load(); }, []);

  const today = toISO();
  const lists = useMemo(() => ({
    upcoming: (rows || []).filter((b) => b.status === 'confirmed' && b.travel_date >= today).reverse(),
    past: (rows || []).filter((b) => b.status === 'confirmed' && b.travel_date < today),
    cancelled: (rows || []).filter((b) => b.status === 'cancelled'),
  }), [rows, today]);

  const cancel = async (b) => {
    if (!window.confirm(`Cancel seat ${b.seat_number} on ${fmtDate(b.travel_date)}?`)) return;
    try { const { data } = await api.delete(`/bookings/${b.id}`); toast.success(data.message); load(); } catch (e) { toast.error(errMsg(e)); }
  };

  const openEdit = async (b) => {
    setEdit({ ...b, newDate: b.travel_date, newSeat: b.seat_number, pickup: b.pickup_stop_id, dropoff: b.dropoff_stop_id });
    const { data } = await api.get(`/routes/${b.route_id}`);
    setRoute(data.route);
  };
  useEffect(() => {
    if (!edit) { setSeatInfo(null); return; }
    api.get(`/schedules/${edit.schedule_id}/seats`, { params: { date: edit.newDate, exclude_booking: edit.id } }).then(({ data }) => setSeatInfo(data)).catch(() => {});
  }, [edit?.newDate, edit?.id]); // eslint-disable-line

  const save = async () => {
    try {
      await api.put(`/bookings/${edit.id}`, { travel_date: edit.newDate, seat_number: edit.newSeat, pickup_stop_id: edit.pickup, dropoff_stop_id: edit.dropoff });
      toast.success('Booking updated');
      setEdit(null);
      load();
    } catch (e) { toast.error(errMsg(e)); }
  };
  const stops = orderedStops(route?.stops, edit?.direction);
  const shown = lists[tab];

  return (
    <>
      <PageHeader title="My bookings" subtitle="Your boarding passes. Cancelling frees the seat straight away." />
      <div className="tabs" role="tablist">
        {['upcoming', 'past', 'cancelled'].map((t) => (<button key={t} role="tab" aria-selected={tab === t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)} style={{ textTransform: 'capitalize' }}>{t} ({lists[t].length})</button>))}
      </div>
      {!rows ? <Skeletons /> : shown.length === 0 ? <div className="card"><Empty icon={Ticket} title={`No ${tab} bookings`} /></div> : (
        <div className="grid g-2">{shown.map((b) => <Pass key={b.id} b={b} onEdit={openEdit} onCancel={cancel} />)}</div>
      )}
      <Modal open={!!edit} title="Change booking" onClose={() => setEdit(null)}
        footer={<><button className="btn btn-ghost" onClick={() => setEdit(null)}>Close</button><button className="btn btn-primary" onClick={save}>Save changes</button></>}>
        {edit && (
          <>
            <div className="field" style={{ marginBottom: 14 }}><label htmlFor="md">Travel date</label>
              <input id="md" type="date" min={today} max={addDays(today, 14)} value={edit.newDate} onChange={(e) => e.target.value && setEdit({ ...edit, newDate: e.target.value })} /></div>
            {seatInfo && !seatInfo.operates ? <p className="hint">This bus does not run on that day.</p> : seatInfo ? (
              <SeatMap capacity={seatInfo.capacity} taken={seatInfo.taken} selected={edit.newSeat} onSelect={(n) => setEdit({ ...edit, newSeat: n })} />
            ) : <Skeletons n={1} />}
            <div className="form-grid" style={{ marginTop: 16 }}>
              <div className="field"><label htmlFor="mp">Pick-up</label><select id="mp" value={edit.pickup} onChange={(e) => setEdit({ ...edit, pickup: Number(e.target.value) })}>{stops.map((s) => <option key={s.id} value={s.id}>{s.stop_name}</option>)}</select></div>
              <div className="field"><label htmlFor="mo">Drop-off</label><select id="mo" value={edit.dropoff} onChange={(e) => setEdit({ ...edit, dropoff: Number(e.target.value) })}>{stops.map((s) => <option key={s.id} value={s.id}>{s.stop_name}</option>)}</select></div>
            </div>
          </>
        )}
      </Modal>
    </>
  );
}
