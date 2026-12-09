import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Bus, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { errMsg } from '../utils/format.js';
import { RouteArt } from '../components/ui.jsx';

export default function Register() {
  const { register } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'student', university_id: '', phone: '', department: '' });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await register(form);
      toast.success('Account created');
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth">
      <section className="auth-art">
        <div className="brand" style={{ padding: 0, position: 'relative' }}>
          <div className="brand-mark"><Bus size={22} /></div>
          <div><b>Smart University Transport</b><small>Management System</small></div>
        </div>
        <div style={{ position: 'relative' }}>
          <h1>Get a seat before the bus fills up.</h1>
          <p>Create your account to book routes, follow live trips and receive transport alerts.</p>
        </div>
        <span />
        <RouteArt className="line" />
      </section>
      <section className="auth-form">
        <form onSubmit={submit}>
          <div><h2>Create account</h2><p className="muted">Admins and authorities are added by the transport office.</p></div>
          <div className="form-grid">
            <div className="field full"><label htmlFor="name">Full name</label><input id="name" required autoComplete="name" value={form.name} onChange={set('name')} /></div>
            <div className="field full"><label htmlFor="email">Email</label><input id="email" type="email" required autoComplete="email" inputMode="email" value={form.email} onChange={set('email')} /></div>
            <div className="field"><label htmlFor="role">I am a</label>
              <select id="role" value={form.role} onChange={set('role')}><option value="student">Student</option><option value="teacher">Teacher</option><option value="driver">Driver</option></select></div>
            <div className="field"><label htmlFor="uid">University ID</label><input id="uid" value={form.university_id} onChange={set('university_id')} /></div>
            <div className="field"><label htmlFor="phone">Phone</label><input id="phone" type="tel" inputMode="tel" autoComplete="tel" value={form.phone} onChange={set('phone')} /></div>
            <div className="field"><label htmlFor="dept">Department</label><input id="dept" value={form.department} onChange={set('department')} /></div>
            <div className="field full"><label htmlFor="password">Password</label><input id="password" type="password" minLength={6} required autoComplete="new-password" value={form.password} onChange={set('password')} placeholder="At least 6 characters" /></div>
          </div>
          <button className="btn btn-primary btn-block" disabled={busy}><UserPlus size={18} />{busy ? 'Creating…' : 'Create account'}</button>
          <p className="muted" style={{ textAlign: 'center' }}>Already registered? <Link to="/login" style={{ color: 'var(--green-d)', fontWeight: 700 }}>Log in</Link></p>
        </form>
      </section>
    </div>
  );
}
