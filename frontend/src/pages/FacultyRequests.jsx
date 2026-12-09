import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { ClipboardList, Plus, Send } from 'lucide-react';
import api from '../api/client.js';
import { Empty, Modal, PageHeader, Skeletons } from '../components/ui.jsx';
import { errMsg, fmtDate } from '../utils/format.js';

const blank = { requested_date: '', preferred_time: '10:00', destination: '', passengers: 1, purpose: '', note: '' };

export default function FacultyRequests() {
  const [rows, setRows] = useState(null);
  const [form, setForm] = useState(blank);
  const [open, setOpen] = useState(false);
  const load = () => api.get('/faculty/requests').then(({ data }) => setRows(data.requests));
  useEffect(() => { load(); }, []);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const save = async () => {
    try { await api.post('/faculty/requests', { ...form, passengers: Number(form.passengers) }); toast.success('Transport request submitted'); setOpen(false); setForm(blank); load(); }
    catch (e) { toast.error(errMsg(e)); }
  };
  return (<><PageHeader title="Faculty Transport Requests" subtitle="Request dedicated transport for teaching, meetings, workshops or university duties."><button className="btn btn-primary" onClick={() => setOpen(true)}><Plus size={18} /> New request</button></PageHeader><div className="card">{!rows ? <Skeletons n={3} /> : rows.length === 0 ? <Empty icon={ClipboardList} title="No requests">Create your first faculty transport request.</Empty> : rows.map((r) => <div className="sched" key={r.id}><div className="time">{fmtDate(r.requested_date)}<small>{r.preferred_time}</small></div><div><b>{r.destination}</b><div className="muted">{r.purpose} · {r.passengers} passenger(s)</div>{r.note && <div className="hint">{r.note}</div>}</div><span className={`badge ${r.status === 'approved' ? 'b-green' : r.status === 'rejected' ? 'b-red' : 'b-blue'}`}>{r.status}</span></div>)}</div><Modal open={open} title="New faculty transport request" onClose={() => setOpen(false)} footer={<><button className="btn btn-ghost" onClick={() => setOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={save}><Send size={16} /> Submit request</button></>}><div className="form-grid"><div className="field"><label>Date</label><input type="date" value={form.requested_date} onChange={set('requested_date')} /></div><div className="field"><label>Preferred time</label><input type="time" value={form.preferred_time} onChange={set('preferred_time')} /></div><div className="field"><label>Destination</label><input value={form.destination} onChange={set('destination')} placeholder="Main Auditorium" /></div><div className="field"><label>Passengers</label><input type="number" min="1" max="50" value={form.passengers} onChange={set('passengers')} /></div><div className="field full"><label>Purpose</label><input value={form.purpose} onChange={set('purpose')} placeholder="Department meeting / workshop" /></div><div className="field full"><label>Additional note</label><input value={form.note} onChange={set('note')} placeholder="Pickup point or special instruction" /></div></div></Modal></>);
}
