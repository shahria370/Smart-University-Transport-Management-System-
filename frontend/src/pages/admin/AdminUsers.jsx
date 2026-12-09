import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Pencil, Plus, Search, Trash2, Users } from 'lucide-react';
import api from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { Empty, Modal, PageHeader, Skeletons, StatusBadge } from '../../components/ui.jsx';
import { errMsg, roleLabel } from '../../utils/format.js';

const blank = { name: '', email: '', password: '', role: 'student', status: 'active', university_id: '', phone: '', department: '', address: '' };

export default function AdminUsers() {
  const { user: me } = useAuth();
  const isAdmin = me.role === 'admin';
  const [users, setUsers] = useState(null);
  const [role, setRole] = useState('');
  const [search, setSearch] = useState('');
  const [edit, setEdit] = useState(null);

  const load = () => api.get('/admin/users', { params: { role: role || undefined, search: search || undefined } }).then(({ data }) => setUsers(data.users));
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [role, search]); // eslint-disable-line

  const set = (k) => (e) => setEdit({ ...edit, [k]: e.target.value });
  const save = async () => {
    try {
      if (edit.id) await api.put(`/admin/users/${edit.id}`, edit); else await api.post('/admin/users', edit);
      toast.success('User saved');
      setEdit(null);
      load();
    } catch (e) { toast.error(errMsg(e)); }
  };
  const remove = async (u) => {
    if (!window.confirm(`Delete ${u.name}? Their bookings are removed too.`)) return;
    try { await api.delete(`/admin/users/${u.id}`); toast.success('User deleted'); load(); } catch (e) { toast.error(errMsg(e)); }
  };

  return (
    <>
      <PageHeader title="Users" subtitle={isAdmin ? 'Create accounts, change roles and suspend access.' : 'Read-only view of all registered users.'}>
        {isAdmin && <button className="btn btn-primary" onClick={() => setEdit(blank)}><Plus size={18} /> Add user</button>}
      </PageHeader>
      <div className="toolbar">
        <div className="field" style={{ maxWidth: 320 }}><label htmlFor="us">Search</label><div style={{ position: 'relative' }}><Search size={16} style={{ position: 'absolute', left: 12, top: 14, color: 'var(--muted)' }} /><input id="us" style={{ paddingLeft: 36 }} placeholder="Name, email or ID" value={search} onChange={(e) => setSearch(e.target.value)} /></div></div>
        <div className="field"><label htmlFor="ur">Role</label><select id="ur" value={role} onChange={(e) => setRole(e.target.value)}><option value="">All roles</option>{Object.entries(roleLabel).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
      </div>
      <div className="card">
        {!users ? <Skeletons /> : users.length === 0 ? <Empty icon={Users} title="No users found" /> : (
          <div className="table-wrap"><table>
            <thead><tr><th>Name</th><th>Role</th><th>University ID</th><th>Phone</th><th>Status</th>{isAdmin && <th />}</tr></thead>
            <tbody>{users.map((u) => (
              <tr key={u.id}>
                <td><b>{u.name}</b><div className="sub">{u.email}</div></td>
                <td>{roleLabel[u.role]}</td><td>{u.university_id || '—'}</td><td>{u.phone || '—'}</td><td><StatusBadge status={u.status} /></td>
                {isAdmin && <td><div className="row-actions">
                  <button className="btn btn-ghost btn-sm btn-icon" aria-label="Edit user" onClick={() => setEdit({ ...u, password: '' })}><Pencil size={15} /></button>
                  <button className="btn btn-danger btn-sm btn-icon" aria-label="Delete user" disabled={u.id === me.id} onClick={() => remove(u)}><Trash2 size={15} /></button>
                </div></td>}
              </tr>))}</tbody>
          </table></div>
        )}
      </div>
      <Modal open={!!edit} title={edit?.id ? 'Edit user' : 'Add user'} onClose={() => setEdit(null)}
        footer={<><button className="btn btn-ghost" onClick={() => setEdit(null)}>Cancel</button><button className="btn btn-primary" onClick={save}>Save user</button></>}>
        {edit && (
          <div className="form-grid">
            <div className="field"><label htmlFor="un">Full name</label><input id="un" value={edit.name} onChange={set('name')} /></div>
            <div className="field"><label htmlFor="ue">Email</label><input id="ue" type="email" value={edit.email} onChange={set('email')} /></div>
            <div className="field"><label htmlFor="uo">Role</label><select id="uo" value={edit.role} onChange={set('role')}>{Object.entries(roleLabel).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
            <div className="field"><label htmlFor="ut">Status</label><select id="ut" value={edit.status} onChange={set('status')}><option value="active">Active</option><option value="suspended">Suspended</option></select></div>
            <div className="field"><label htmlFor="ui">University ID</label><input id="ui" value={edit.university_id || ''} onChange={set('university_id')} /></div>
            <div className="field"><label htmlFor="up">Phone</label><input id="up" type="tel" value={edit.phone || ''} onChange={set('phone')} /></div>
            <div className="field"><label htmlFor="ud">Department</label><input id="ud" value={edit.department || ''} onChange={set('department')} /></div>
            <div className="field"><label htmlFor="uw">{edit.id ? 'New password (optional)' : 'Password'}</label><input id="uw" type="password" autoComplete="new-password" value={edit.password} onChange={set('password')} /></div>
          </div>
        )}
      </Modal>
    </>
  );
}
