import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Bus, Pencil, Phone, Plus, Trash2, User } from 'lucide-react';
import api from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Empty, Modal, PageHeader, Skeletons, StatusBadge } from '../components/ui.jsx';
import { errMsg } from '../utils/format.js';

const blank = { bus_number: '', name: '', capacity: 40, status: 'active', driver_id: '' };

export default function Buses() {
  const { user } = useAuth();
  const isAdmin = user.role === 'admin';
  const [buses, setBuses] = useState(null);
  const [drivers, setDrivers] = useState([]);
  const [edit, setEdit] = useState(null);

  const load = () => api.get('/buses').then(({ data }) => setBuses(data.buses));
  useEffect(() => {
    load();
    if (isAdmin) api.get('/admin/drivers').then(({ data }) => setDrivers(data.drivers));
  }, [isAdmin]);

  const save = async () => {
    try {
      const body = { ...edit, driver_id: edit.driver_id || null };
      if (edit.id) await api.put(`/buses/${edit.id}`, body); else await api.post('/buses', body);
      toast.success(edit.id ? 'Bus updated' : 'Bus added');
      setEdit(null);
      load();
    } catch (e) { toast.error(errMsg(e)); }
  };
  const remove = async (b) => {
    if (!window.confirm(`Remove ${b.bus_number}? Its schedules and bookings are removed too.`)) return;
    try { await api.delete(`/buses/${b.id}`); toast.success('Bus removed'); load(); } catch (e) { toast.error(errMsg(e)); }
  };
  const set = (k) => (e) => setEdit({ ...edit, [k]: e.target.value });

  return (
    <>
      <PageHeader title="Buses" subtitle="Every bus in the university fleet, with its driver and current state.">
        {isAdmin && <button className="btn btn-primary" onClick={() => setEdit(blank)}><Plus size={18} /> Add bus</button>}
      </PageHeader>
      {!buses ? <Skeletons /> : buses.length === 0 ? <div className="card"><Empty icon={Bus} title="No buses yet" /></div> : (
        <div className="grid g-auto">
          {buses.map((b) => (
            <article key={b.id} className="card bus-card">
              <div className="bus-top">
                <div><span className="plate">{b.bus_number}</span><h3 style={{ margin: '10px 0 0' }}>{b.name}</h3></div>
                <StatusBadge status={b.status} />
              </div>
              <dl className="kv">
                <dt>Seats</dt><dd>{b.capacity}</dd>
                <dt>Right now</dt><dd><StatusBadge status={b.current_status} /></dd>
                <dt><User size={14} style={{ verticalAlign: -2 }} /> Driver</dt><dd>{b.driver_name || 'Not assigned'}</dd>
                {b.driver_phone && (<><dt><Phone size={14} style={{ verticalAlign: -2 }} /> Phone</dt><dd><a href={`tel:${b.driver_phone}`} style={{ color: 'var(--green-d)' }}>{b.driver_phone}</a></dd></>)}
              </dl>
              {isAdmin && (
                <div className="row-actions">
                  <button className="btn btn-ghost btn-sm" onClick={() => setEdit({ ...b, driver_id: b.driver_id || '' })}><Pencil size={15} /> Edit</button>
                  <button className="btn btn-danger btn-sm" onClick={() => remove(b)}><Trash2 size={15} /> Remove</button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
      <Modal open={!!edit} title={edit?.id ? 'Edit bus' : 'Add bus'} onClose={() => setEdit(null)}
        footer={<><button className="btn btn-ghost" onClick={() => setEdit(null)}>Cancel</button><button className="btn btn-primary" onClick={save}>Save bus</button></>}>
        {edit && (
          <div className="form-grid">
            <div className="field"><label htmlFor="bn">Bus number</label><input id="bn" value={edit.bus_number} onChange={set('bus_number')} placeholder="DH-1106" /></div>
            <div className="field"><label htmlFor="bm">Bus name</label><input id="bm" value={edit.name} onChange={set('name')} placeholder="Teesta" /></div>
            <div className="field"><label htmlFor="bc">Seats</label><input id="bc" type="number" min="4" max="80" value={edit.capacity} onChange={set('capacity')} /></div>
            <div className="field"><label htmlFor="bs">Service status</label><select id="bs" value={edit.status} onChange={set('status')}><option value="active">Active</option><option value="maintenance">Maintenance</option><option value="inactive">Inactive</option></select></div>
            <div className="field full"><label htmlFor="bd">Driver</label>
              <select id="bd" value={edit.driver_id} onChange={set('driver_id')}><option value="">No driver</option>{drivers.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></div>
          </div>
        )}
      </Modal>
    </>
  );
}
