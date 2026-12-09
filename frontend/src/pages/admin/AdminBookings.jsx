import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { ClipboardList, Search, XCircle } from 'lucide-react';
import api from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { Empty, PageHeader, Skeletons, StatusBadge } from '../../components/ui.jsx';
import { dirLabel, errMsg, fmtDate, fmtTime, roleLabel } from '../../utils/format.js';

export default function AdminBookings() {
  const { user } = useAuth();
  const isAdmin = user.role === 'admin';
  const [rows, setRows] = useState(null);
  const [f, setF] = useState({ date: '', status: '', search: '' });

  const load = () => api.get('/bookings/all', { params: { date: f.date || undefined, status: f.status || undefined, search: f.search || undefined } }).then(({ data }) => setRows(data.bookings));
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [f]); // eslint-disable-line

  const cancel = async (b) => {
    if (!window.confirm(`Cancel seat ${b.seat_number} for ${b.user_name}? They will be notified.`)) return;
    try { await api.delete(`/bookings/${b.id}`); toast.success('Booking cancelled'); load(); } catch (e) { toast.error(errMsg(e)); }
  };
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  return (
    <>
      <PageHeader title="Bookings" subtitle={isAdmin ? 'Every seat reservation. Cancel one to free the seat and notify the rider.' : 'Read-only list of seat reservations.'} />
      <div className="toolbar">
        <div className="field"><label htmlFor="bs">Search</label><div style={{ position: 'relative' }}><Search size={16} style={{ position: 'absolute', left: 12, top: 14, color: 'var(--muted)' }} /><input id="bs" style={{ paddingLeft: 36 }} placeholder="Name, email or bus" value={f.search} onChange={set('search')} /></div></div>
        <div className="field"><label htmlFor="bd">Travel date</label><input id="bd" type="date" value={f.date} onChange={set('date')} /></div>
        <div className="field"><label htmlFor="bt">Status</label><select id="bt" value={f.status} onChange={set('status')}><option value="">All</option><option value="confirmed">Confirmed</option><option value="cancelled">Cancelled</option></select></div>
      </div>
      <div className="card">
        {!rows ? <Skeletons /> : rows.length === 0 ? <Empty icon={ClipboardList} title="No bookings match" /> : (
          <div className="table-wrap"><table>
            <thead><tr><th>Rider</th><th>Trip</th><th>Date</th><th>Seat</th><th>Stops</th><th>Status</th>{isAdmin && <th />}</tr></thead>
            <tbody>{rows.map((b) => (
              <tr key={b.id}>
                <td><b>{b.user_name}</b><div className="sub">{roleLabel[b.user_role]} · {b.university_id || b.user_email}</div></td>
                <td>{b.route_name}<div className="sub">{b.bus_number} · {fmtTime(b.departure_time)} · {dirLabel(b.direction)}</div></td>
                <td>{fmtDate(b.travel_date)}</td><td><b>{b.seat_number}</b></td>
                <td>{b.pickup_name || '—'} → {b.dropoff_name || '—'}</td>
                <td><StatusBadge status={b.status} /></td>
                {isAdmin && <td><div className="row-actions">{b.status === 'confirmed' && <button className="btn btn-danger btn-sm" onClick={() => cancel(b)}><XCircle size={15} /> Cancel</button>}</div></td>}
              </tr>))}</tbody>
          </table></div>
        )}
      </div>
    </>
  );
}
