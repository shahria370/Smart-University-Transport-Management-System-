import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell, Bus, LogOut, Menu, Moon, Sun } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { navFor } from '../config/nav.js';
import { roleLabel } from '../utils/format.js';
import usePolling from '../hooks/usePolling.js';
import api from '../api/client.js';

export default function Layout() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const nav = navFor(user.role);
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const [theme, setTheme] = useState(() => localStorage.getItem('sutms_theme') || 'light');

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('sutms_theme', theme);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#08121f' : '#0c1b2e');
  }, [theme]);
  useEffect(() => setOpen(false), [pathname]);

  usePolling(async () => {
    const { data } = await api.get('/notifications/unread-count');
    setUnread(data.count);
  }, 15000);

  const current = nav.find((n) => (n.to === '/' ? pathname === '/' : pathname.startsWith(n.to)));

  return (
    <div className="shell">
      <aside className={`sidebar${open ? ' open' : ''}`}>
        <div className="brand">
          <img className="brand-logo" src="/smart-university-transport-logo.webp" alt="Smart University Transport" />
          <div><b>Smart University</b><small>Transport Management</small></div>
        </div>
        <nav className="nav" aria-label="Main">
          {nav.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} end={to === '/'}>
              <Icon size={19} />
              {label}
              {to === '/notifications' && unread > 0 && <span className="dot">{unread > 99 ? '99+' : unread}</span>}
            </NavLink>
          ))}
        </nav>
        <div className="side-foot">
          <div className="who">
            <div className="avatar">{user.name.slice(0, 1).toUpperCase()}</div>
            <div><b>{user.name}</b><small>{roleLabel[user.role]}</small></div>
          </div>
          <button className="btn btn-ghost btn-sm" style={{ color: '#dce6f2', borderColor: '#2a4666' }} onClick={logout}><LogOut size={16} /> Log out</button>
        </div>
      </aside>
      <div className={`scrim${open ? ' show' : ''}`} onClick={() => setOpen(false)} />

      <div className="main">
        <header className="topbar">
          <button className="btn btn-ghost btn-icon menu-btn" onClick={() => setOpen(true)} aria-label="Open menu"><Menu size={20} /></button>
          <div><b style={{ fontFamily: 'var(--font-display)', fontSize: 18 }}>{current?.label === 'Home' ? 'Dashboard' : current?.label}</b><small className="top-role"> · {roleLabel[user.role]}</small></div>
          <span className="spacer" />
          <button className="btn btn-ghost btn-icon" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label="Switch theme">{theme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}</button>
          <NavLink to="/notifications" className="btn btn-ghost btn-icon bell" aria-label={`Alerts, ${unread} unread`}>
            <Bell size={19} />{unread > 0 && <i>{unread > 99 ? '99+' : unread}</i>}
          </NavLink>
        </header>
        <main className="content">
          <AnimatePresence mode="wait">
            <motion.div key={pathname} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.16 }}>
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <nav className="bottom-nav" aria-label="Quick">
        {nav.slice(0, 4).map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} end={to === '/'}><Icon size={20} />{label.split(' ')[0]}</NavLink>
        ))}
        <button onClick={() => setOpen(true)}><Menu size={20} />More</button>
      </nav>
    </div>
  );
}
