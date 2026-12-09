import { useState } from 'react';
import toast from 'react-hot-toast';
import { Bell, CheckCheck, Clock, Megaphone, Route as RouteIcon, Send, Ticket, Trash2, TriangleAlert, XCircle, Info } from 'lucide-react';
import api from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import usePolling from '../hooks/usePolling.js';
import { Empty, PageHeader, Skeletons } from '../components/ui.jsx';
import { errMsg, timeAgo } from '../utils/format.js';

const KIND = {
  info: { icon: Info, color: 'var(--sky)' }, delay: { icon: Clock, color: '#e8a000' }, cancellation: { icon: XCircle, color: 'var(--coral)' },
  route_change: { icon: RouteIcon, color: 'var(--sky)' }, alert: { icon: TriangleAlert, color: 'var(--coral)' }, booking: { icon: Ticket, color: 'var(--green)' },
};

export default function Notifications() {
  const { user } = useAuth();
  const canSend = user.role === 'admin';
  const [items, setItems] = useState(null);
  const [form, setForm] = useState({ title: '', message: '', type: 'info', target_role: '' });
  const load = () => api.get('/notifications').then(({ data }) => setItems(data.notifications));
  usePolling(load, 15000);

  const open = async (n) => {
    if (n.is_read) return;
    setItems((list) => list.map((x) => (x.id === n.id ? { ...x, is_read: true } : x)));
    api.put(`/notifications/${n.id}/read`).catch(() => {});
  };
  const readAll = async () => { await api.put('/notifications/read-all'); load(); };
  const send = async (e) => {
    e.preventDefault();
    try { await api.post('/notifications', form); toast.success('Notice sent'); setForm({ ...form, title: '', message: '' }); load(); } catch (err) { toast.error(errMsg(err)); }
  };
  const remove = async (n) => { try { await api.delete(`/notifications/${n.id}`); load(); } catch (err) { toast.error(errMsg(err)); } };
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const unread = (items || []).filter((n) => !n.is_read).length;

  return (
    <>
      <PageHeader title="Alerts" subtitle="Delays, cancellations, route changes and booking updates.">
        <button className="btn btn-ghost" onClick={readAll} disabled={!unread}><CheckCheck size={18} /> Mark all read</button>
      </PageHeader>
      <div className={canSend ? 'grid g-main' : ''}>
        <div className="card" style={{ padding: 0 }}>
          {!items ? <div style={{ padding: 16 }}><Skeletons /></div> : items.length === 0 ? <Empty icon={Bell} title="You are all caught up">New alerts will show here.</Empty> : items.map((n) => {
            const k = KIND[n.type] || KIND.info;
            return (
              <div key={n.id} className={`notice${n.is_read ? '' : ' unread'}`} onClick={() => open(n)} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && open(n)}>
                <div className="ico" style={{ '--c': k.color }}><k.icon size={19} /></div>
                <div style={{ flex: 1, paddingRight: 18 }}><b>{n.title}</b><p>{n.message}</p><small>{timeAgo(n.created_at)}</small></div>
                {user.role === 'admin' && <button className="btn btn-ghost btn-icon btn-sm" aria-label="Delete notice" onClick={(e) => { e.stopPropagation(); remove(n); }}><Trash2 size={15} /></button>}
              </div>
            );
          })}
        </div>
        {canSend && (
          <form className="card" onSubmit={send} style={{ alignSelf: 'start' }}>
            <h3><Megaphone size={18} style={{ verticalAlign: -3 }} /> Send a notice</h3>
            <div className="grid">
              <div className="field"><label htmlFor="nt">Title</label><input id="nt" required value={form.title} onChange={set('title')} placeholder="Route 2 diverted today" /></div>
              <div className="field"><label htmlFor="nm">Message</label><textarea id="nm" required value={form.message} onChange={set('message')} /></div>
              <div className="form-grid">
                <div className="field"><label htmlFor="ny">Type</label><select id="ny" value={form.type} onChange={set('type')}>{['info', 'delay', 'cancellation', 'route_change', 'alert'].map((t) => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select></div>
                <div className="field"><label htmlFor="na">Send to</label><select id="na" value={form.target_role} onChange={set('target_role')}><option value="">Everyone</option><option value="student">Students</option><option value="teacher">Teachers</option><option value="driver">Drivers</option><option value="admin">Transport admins</option><option value="authority">Authorities</option></select></div>
              </div>
              <button className="btn btn-primary"><Send size={17} /> Send notice</button>
            </div>
          </form>
        )}
      </div>
    </>
  );
}
