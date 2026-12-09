import { useEffect, useState } from 'react';
import { BarChart3, Bus, CalendarClock, Route, ShieldCheck, Users } from 'lucide-react';
import api from '../api/client.js';
import { PageHeader, Skeletons, StatCard } from '../components/ui.jsx';

export default function AuthorityOversight() {
  const [d, setD] = useState(null);
  useEffect(() => { api.get('/dashboard').then(({ data }) => setD(data)); }, []);
  if (!d) return <Skeletons n={4} />;
  return (<><PageHeader title="University Transport Oversight" subtitle="Read-only management view for university authority. No operational records can be changed from this workspace."><span className="badge b-green"><ShieldCheck size={14} /> Read-only</span></PageHeader><div className="grid g-4"><StatCard icon={Bus} value={`${d.buses.active}/${d.buses.total}`} label="Active / total buses" /><StatCard icon={Route} value={d.stats.routes} label="Routes" color="var(--sky)" /><StatCard icon={CalendarClock} value={d.stats.schedules} label="Schedules" color="var(--amber)" /><StatCard icon={Users} value={d.stats.users} label="Registered users" color="var(--coral)" /></div><div className="grid g-main" style={{ marginTop: 16 }}><div className="card"><h3>Operational status</h3><dl className="kv"><dt>Trips currently active</dt><dd>{d.stats.liveTrips}</dd><dt>Bookings today</dt><dd>{d.stats.bookedToday}</dd><dt>Delayed buses</dt><dd>{d.buses.delayed}</dd><dt>Breakdowns</dt><dd>{d.buses.broken}</dd></dl></div><div className="card"><h3>Usage trend</h3><div className="bars">{d.week.map((w) => <div key={w.day}><span>{w.c}</span><i style={{ height: `${Math.max(4, (w.c / Math.max(1, ...d.week.map(x => x.c))) * 100)}%` }} /><span>{w.day.slice(5)}</span></div>)}</div></div></div><div className="card" style={{ marginTop: 16 }}><h3>Leadership note</h3><p className="muted">This role is intentionally separated from transport operations. Authority users can inspect performance, fleet health and schedule information, but cannot create, edit or delete operational data.</p></div></>);
}
