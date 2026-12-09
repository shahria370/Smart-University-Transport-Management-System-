import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { CheckCircle, ClipboardCheck, XCircle } from 'lucide-react';
import api from '../../api/client.js';
import { Empty, PageHeader, Skeletons } from '../../components/ui.jsx';
import { errMsg, fmtDate } from '../../utils/format.js';

export default function AdminFacultyRequests() {
  const [rows, setRows] = useState(null);
  const load = () => api.get('/faculty/admin/requests').then(({ data }) => setRows(data.requests));
  useEffect(() => { load(); }, []);
  const decide = async (id, status) => { try { await api.put(`/faculty/admin/requests/${id}`, { status }); toast.success(`Request ${status}`); load(); } catch (e) { toast.error(errMsg(e)); } };
  return (<><PageHeader title="Faculty Request Control" subtitle="Transport admin reviews and decides dedicated faculty transport requests." /><div className="card">{!rows ? <Skeletons n={4} /> : rows.length === 0 ? <Empty icon={ClipboardCheck} title="No faculty requests" /> : rows.map(r => <div className="sched" key={r.id}><div className="time">{fmtDate(r.requested_date)}<small>{r.preferred_time}</small></div><div><b>{r.teacher_name}</b><div className="muted">{r.teacher_email} · {r.department}</div><div>{r.destination} · {r.passengers} passenger(s) · {r.purpose}</div>{r.note && <div className="hint">{r.note}</div>}</div><div className="row-actions"><span className={`badge ${r.status === 'approved' ? 'b-green' : r.status === 'rejected' ? 'b-red' : 'b-blue'}`}>{r.status}</span>{r.status === 'pending' && <><button className="btn btn-primary btn-sm" onClick={() => decide(r.id, 'approved')}><CheckCircle size={15}/>Approve</button><button className="btn btn-danger btn-sm" onClick={() => decide(r.id, 'rejected')}><XCircle size={15}/>Reject</button></>}</div></div>)}</div></>);
}
