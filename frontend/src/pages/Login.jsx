import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Bus, LogIn, MousePointerClick } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { errMsg } from '../utils/format.js';
import { RouteArt } from '../components/ui.jsx';

const DEMO = [
  ['Student', 'student@diu.edu.bd'],
  ['Teacher', 'teacher@diu.edu.bd'],
  ['Driver', 'driver1@diu.edu.bd'],
  ['Transport Admin', 'admin@diu.edu.bd'],
  ['University Authority', 'authority@diu.edu.bd'],
];
const DEMO_PASSWORD = 'Password@123';

export default function Login() {
  const { login } = useAuth();
  const [form, setForm] = useState({ email: '', password: '' });
  const [busy, setBusy] = useState(false);

  const fillDemo = (email) => setForm({ email, password: DEMO_PASSWORD });
  const quickLogin = async (email) => {
    setForm({ email, password: DEMO_PASSWORD });
    setBusy(true);
    try {
      const u = await login(email, DEMO_PASSWORD);
      toast.success(`Welcome, ${u.name.split(' ')[0]}`);
    } catch (err) {
      toast.error(errMsg(err));
    } finally { setBusy(false); }
  };
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const u = await login(form.email.trim().toLowerCase(), form.password);
      toast.success(`Welcome back, ${u.name.split(' ')[0]}`);
    } catch (err) {
      toast.error(errMsg(err));
    } finally { setBusy(false); }
  };

  return (
    <div className="auth">
      <section className="auth-art">
        <div className="brand" style={{ padding: 0, position: 'relative' }}>
          <img className="auth-logo" src="/smart-university-transport-logo.webp" alt="Smart University Transport" />
          <div><b>Smart University</b><small>Transport Management System</small></div>
        </div>
        <div style={{ position: 'relative' }}>
          <h1>One transport platform, five clear roles.</h1>
          <p>Every account gets its own workspace, permissions and controls—student booking, faculty requests, driver trip control, admin management and authority oversight.</p>
        </div>
        <div className="roles">
          {['Student', 'Teacher', 'Driver', 'Transport admin', 'University authority'].map((r) => <span key={r} className="chip">{r}</span>)}
        </div>
        <RouteArt className="line" />
      </section>

      <section className="auth-form">
        <form onSubmit={submit}>
          <div><h2>Log in</h2><p className="muted">Use your university email or a demo account below.</p></div>
          <div className="field"><label htmlFor="email">Email</label><input id="email" type="email" autoComplete="email" inputMode="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="name@diu.edu.bd" /></div>
          <div className="field"><label htmlFor="password">Password</label><input id="password" type="password" autoComplete="current-password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div>
          <button className="btn btn-primary btn-block" disabled={busy}><LogIn size={18} />{busy ? 'Logging in…' : 'Log in'}</button>
          <p className="muted" style={{ textAlign: 'center' }}>New here? <Link to="/register" style={{ color: 'var(--green-d)', fontWeight: 700 }}>Create an account</Link></p>
          <div className="demo">
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'center' }}>
              <div><b>Demo logins</b><div className="muted" style={{ marginTop: 3 }}>Password: <code>{DEMO_PASSWORD}</code></div></div>
              <MousePointerClick size={18} />
            </div>
            <div className="demo-list">
              {DEMO.map(([label, email]) => (
                <div className="demo-row" key={email}>
                  <div><b>{label}</b><small>{email}</small></div>
                  <div style={{ display: 'flex', gap: 6 }}><button type="button" onClick={() => fillDemo(email)}>Use</button><button type="button" className="demo-login" onClick={() => quickLogin(email)} disabled={busy}>Login</button></div>
                </div>
              ))}
            </div>
          </div>
        </form>
      </section>
    </div>
  );
}
