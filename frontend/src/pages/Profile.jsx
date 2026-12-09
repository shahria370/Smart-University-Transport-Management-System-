import { useState } from 'react';
import toast from 'react-hot-toast';
import { KeyRound, Save } from 'lucide-react';
import api from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { PageHeader } from '../components/ui.jsx';
import { errMsg, roleLabel } from '../utils/format.js';

export default function Profile() {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState({ name: user.name || '', phone: user.phone || '', department: user.department || '', address: user.address || '', university_id: user.university_id || '' });
  const [pw, setPw] = useState({ current_password: '', new_password: '' });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.put('/profile', form);
      setUser(data.user);
      toast.success('Profile saved');
    } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };
  const changePw = async (e) => {
    e.preventDefault();
    try {
      await api.put('/profile/password', pw);
      setPw({ current_password: '', new_password: '' });
      toast.success('Password updated');
    } catch (err) { toast.error(errMsg(err)); }
  };

  return (
    <>
      <PageHeader title="Profile" subtitle="Keep your contact details current so the transport office can reach you." />
      <div className="grid g-main">
        <form className="card" onSubmit={save}>
          <h3>Personal details</h3>
          <div className="form-grid">
            <div className="field"><label htmlFor="pn">Full name</label><input id="pn" required value={form.name} onChange={set('name')} /></div>
            <div className="field"><label>Email</label><input value={user.email} disabled /></div>
            <div className="field"><label htmlFor="pr">Role</label><input id="pr" value={roleLabel[user.role]} disabled /></div>
            <div className="field"><label htmlFor="pu">University ID</label><input id="pu" value={form.university_id} onChange={set('university_id')} /></div>
            <div className="field"><label htmlFor="pp">Phone</label><input id="pp" type="tel" inputMode="tel" value={form.phone} onChange={set('phone')} /></div>
            <div className="field"><label htmlFor="pd">Department</label><input id="pd" value={form.department} onChange={set('department')} /></div>
            <div className="field full"><label htmlFor="pa">Address</label><input id="pa" value={form.address} onChange={set('address')} /></div>
          </div>
          <div className="modal-foot"><button className="btn btn-primary" disabled={busy}><Save size={17} /> Save changes</button></div>
        </form>
        <form className="card" onSubmit={changePw} style={{ alignSelf: 'start' }}>
          <h3>Change password</h3>
          <div className="grid">
            <div className="field"><label htmlFor="cp">Current password</label><input id="cp" type="password" autoComplete="current-password" required value={pw.current_password} onChange={(e) => setPw({ ...pw, current_password: e.target.value })} /></div>
            <div className="field"><label htmlFor="np">New password</label><input id="np" type="password" autoComplete="new-password" minLength={6} required value={pw.new_password} onChange={(e) => setPw({ ...pw, new_password: e.target.value })} /></div>
            <button className="btn btn-ghost"><KeyRound size={17} /> Update password</button>
          </div>
        </form>
      </div>
    </>
  );
}
