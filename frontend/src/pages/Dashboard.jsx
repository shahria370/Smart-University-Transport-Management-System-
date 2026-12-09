import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Armchair, Bell, Bus, CalendarCheck, Radar, Ticket, TrendingUp, TriangleAlert, Users, Send, ClipboardList, ShieldCheck } from 'lucide-react';
import api from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Empty, RouteArt, Skeletons, StatCard } from '../components/ui.jsx';
import { dirLabel, fmtDate, fmtDay, fmtTime, roleLabel } from '../utils/format.js';
import DIUTransportMap from '../components/DIUTransportMap.jsx';

function Hero({ user, line, children }) {
  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  return (
    <section className="hero">
      <RouteArt />
      <p style={{ marginTop: 0 }}>{roleLabel[user.role]}</p>
      <h1>{greet}, {user.name.split(' ')[0]}.</h1>
      <p style={{ maxWidth: '38ch' }}>{line}</p>
      <div className="chips">{children}</div>
    </section>
  );
}

function RiderDashboard({ d, user }) {
  return (
    <>
      <Hero user={user} line={d.upcoming.length ? 'Your next seat is reserved. Open the live map when it is time to leave.' : 'You have no upcoming trips. Pick a route and reserve a seat.'}>
        <Link to="/book" className="btn btn-amber"><Armchair size={18} /> Book a seat</Link>
        <Link to="/tracking" className="chip"><Radar size={15} /> Live map</Link>
      </Hero>
      <div className="grid g-4" style={{ marginBottom: 16 }}>
        <StatCard icon={Ticket} value={d.stats.upcoming} label="Upcoming bookings" />
        <StatCard icon={CalendarCheck} value={d.stats.completed} label="Trips taken" color="var(--sky)" />
        <StatCard icon={Radar} value={d.stats.liveTrips} label="Buses on the road now" color="var(--amber)" />
        <StatCard icon={Bell} value={d.unread} label="Unread alerts" color="var(--coral)" />
      </div>
      <div className="card">
        <h3>Upcoming trips</h3>
        {d.upcoming.length === 0 ? (
          <Empty icon={Ticket} title="No trips booked">Reserve a seat and it will show up here.</Empty>
        ) : (
          d.upcoming.map((b) => (
            <div key={b.id} className="sched" style={{ gridTemplateColumns: '120px minmax(0,1fr) auto' }}>
              <div className="time">{fmtTime(b.departure_time)}<small>{fmtDay(b.travel_date)}, {fmtDate(b.travel_date).split(', ')[1]?.slice(0, 6)}</small></div>
              <div><b>{b.route_name}</b><div className="muted">{dirLabel(b.direction)} · {b.bus_number} · {b.pickup_name} → {b.dropoff_name}</div></div>
              <span className="badge b-green">Seat {b.seat_number}</span>
            </div>
          ))
        )}
        <Link to="/my-bookings" className="btn btn-ghost btn-sm" style={{ marginTop: 12 }}>All bookings <ArrowRight size={15} /></Link>
      </div>
      <div style={{ marginTop: 16 }}>
        <DIUTransportMap compact height={330} title="DIU pickup & drop-off locations" />
      </div>
    </>
  );
}


function TeacherDashboard({ d, user }) {
  return (
    <>
      <Hero user={user} line={d.pendingRequests ? `You have ${d.pendingRequests} faculty transport request(s) waiting for review.` : 'Use Faculty Requests to submit a transport requirement for teaching or university work.'}>
        <Link to="/faculty/requests" className="btn btn-amber"><Send size={18} /> Faculty request</Link>
        <Link to="/schedules" className="chip"><CalendarCheck size={15} /> Faculty schedules</Link>
      </Hero>
      <div className="grid g-3" style={{ marginBottom: 16 }}>
        <StatCard icon={ClipboardList} value={d.stats.totalRequests} label="My requests" />
        <StatCard icon={CalendarCheck} value={d.stats.approvedRequests} label="Approved" color="var(--sky)" />
        <StatCard icon={Bell} value={d.unread} label="Unread alerts" color="var(--coral)" />
      </div>
      <div className="card">
        <h3>Recent faculty requests</h3>
        {d.requests.length === 0 ? <Empty icon={ClipboardList} title="No requests yet">Create a request when you need dedicated transport support.</Empty> : d.requests.map((r) => (
          <div key={r.id} className="sched">
            <div className="time">{fmtDate(r.requested_date)}<small>{r.preferred_time}</small></div>
            <div><b>{r.destination}</b><div className="muted">{r.purpose} · {r.passengers} passenger(s)</div></div>
            <span className={`badge ${r.status === 'approved' ? 'b-green' : r.status === 'rejected' ? 'b-red' : 'b-blue'}`}>{r.status}</span>
          </div>
        ))}
      </div>
    </>
  );
}

function AuthorityDashboard({ d, user }) {
  return (
    <>
      <Hero user={user} line="Read-only operational oversight for university leadership. Review transport performance without changing operational records.">
        <Link to="/authority/oversight" className="btn btn-amber"><ShieldCheck size={18} /> Open oversight report</Link>
        <Link to="/tracking" className="chip"><Radar size={15} /> Fleet status</Link>
      </Hero>
      <div className="grid g-4" style={{ marginBottom: 16 }}>
        <StatCard icon={Radar} value={d.stats.liveTrips} label="Trips on road" />
        <StatCard icon={Ticket} value={d.stats.bookedToday} label="Bookings today" color="var(--sky)" />
        <StatCard icon={Bus} value={`${d.buses.active}/${d.buses.total}`} label="Active fleet" color="var(--amber)" />
        <StatCard icon={Users} value={d.stats.users} label="Total accounts" color="var(--coral)" />
      </div>
      <div className="card">
        <h3>Leadership snapshot</h3>
        <div className="grid g-3"><div className="card"><b>{d.stats.routes}</b><div className="muted">Routes</div></div><div className="card"><b>{d.stats.schedules}</b><div className="muted">Schedules</div></div><div className="card"><b>{d.buses.delayed}</b><div className="muted">Delayed buses</div></div></div>
      </div>
    </>
  );
}

function DriverDashboard({ d, user }) {
  return (
    <>
      <Hero user={user} line={d.bus ? `You are driving ${d.bus.name} (${d.bus.bus_number}) today.` : 'No bus is assigned to you yet. Ask the transport office.'}>
        <Link to="/driver" className="btn btn-amber"><Bus size={18} /> Open my trip</Link>
      </Hero>
      <div className="grid g-3" style={{ marginBottom: 16 }}>
        <StatCard icon={CalendarCheck} value={d.stats.todayTrips} label="Trips today" />
        <StatCard icon={TrendingUp} value={d.stats.completed} label="Trips completed" color="var(--sky)" />
        <StatCard icon={Bell} value={d.unread} label="Unread alerts" color="var(--coral)" />
      </div>
      <div className="card">
        <h3>Today&apos;s schedule</h3>
        {d.todays.length === 0 ? <Empty icon={CalendarCheck} title="No trips today" /> : d.todays.map((s) => (
          <div key={s.id} className="sched">
            <div className="time">{fmtTime(s.departure_time)}<small>Arrives {fmtTime(s.arrival_time)}</small></div>
            <div><b>{s.route_name}</b><div className="muted">{dirLabel(s.direction)}</div></div>
            <span className="badge b-blue">{s.booked_seats} booked</span>
          </div>
        ))}
      </div>
    </>
  );
}

function StaffDashboard({ d, user }) {
  const max = Math.max(1, ...d.week.map((w) => w.c));
  const topMax = Math.max(1, ...d.topRoutes.map((r) => r.c));
  const people = (d.users.student || 0) + (d.users.teacher || 0);
  return (
    <>
      <Hero user={user} line={d.buses.delayed + d.buses.broken ? `${d.buses.delayed} delayed and ${d.buses.broken} broken-down bus(es) need attention.` : 'All buses are running as planned.'}>
        <Link to="/tracking" className="btn btn-amber"><Radar size={18} /> Live map</Link>
        <Link to="/admin/bookings" className="chip">Bookings</Link>
      </Hero>
      <div className="grid g-4" style={{ marginBottom: 16 }}>
        <StatCard icon={Radar} value={d.stats.liveTrips} label="Trips on the road" />
        <StatCard icon={Ticket} value={d.stats.bookedToday} label="Seats booked today" color="var(--sky)" />
        <StatCard icon={Bus} value={`${d.buses.active}/${d.buses.total}`} label="Buses in service" color="var(--amber)" />
        <StatCard icon={Users} value={people} label="Students and teachers" color="var(--coral)" />
      </div>
      <div className="grid g-main">
        <div className="card">
          <h3>Seats booked, last 7 days</h3>
          <div className="bars">{d.week.map((w) => (<div key={w.day}><span>{w.c}</span><i style={{ height: `${(w.c / max) * 100}%` }} /><span>{fmtDay(w.day)}</span></div>))}</div>
        </div>
        <div className="card">
          <h3>Busiest routes (30 days)</h3>
          {d.topRoutes.length === 0 ? <p className="muted">No bookings yet.</p> : d.topRoutes.map((r) => (
            <div className="hbar" key={r.name}><div><span>{r.name}</span><span>{r.c}</span></div><i style={{ width: `${(r.c / topMax) * 100}%` }} /></div>
          ))}
        </div>
      </div>
      <div className="grid g-main" style={{ marginTop: 16 }}>
        <div className="card">
          <h3>Latest bookings</h3>
          {d.recent.length === 0 ? <p className="muted">Nothing booked yet.</p> : d.recent.map((r) => (
            <div key={r.id} className="notice" style={{ padding: '10px 0' }}>
              <div className="ico" style={{ '--c': 'var(--green)' }}><Ticket size={18} /></div>
              <div><b>{r.user_name}</b><small>{r.route_name} · {r.bus_number} · seat {r.seat_number} · {fmtDate(r.travel_date)}</small></div>
            </div>
          ))}
        </div>
        <div className="card">
          <h3>Fleet</h3>
          <dl className="kv">
            <dt>Total buses</dt><dd>{d.buses.total}</dd><dt>Delayed now</dt><dd>{d.buses.delayed}</dd>
            <dt>Broken down</dt><dd style={{ color: d.buses.broken ? 'var(--coral)' : undefined }}>{d.buses.broken}{d.buses.broken ? <TriangleAlert size={14} style={{ marginLeft: 6, verticalAlign: -2 }} /> : null}</dd>
            <dt>Routes</dt><dd>{d.stats.routes}</dd><dt>Drivers</dt><dd>{d.users.driver || 0}</dd><dt>Teachers</dt><dd>{d.users.teacher || 0}</dd><dt>Students</dt><dd>{d.users.student || 0}</dd>
          </dl>
        </div>
      </div>
    </>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [d, setD] = useState(null);
  const [error, setError] = useState('');
  const load = () => api.get('/dashboard').then(({ data }) => { setD(data); setError(''); }).catch((e) => { setError(e?.response?.data?.message || 'Dashboard data is temporarily unavailable. Your role workspace is still ready.'); });
  useEffect(() => { load(); }, []);
  if (!d) {
    const fallback = { role: user.role, unread: 0, stats: { upcoming: 0, completed: 0, liveTrips: 0, todayRuns: 0, totalRequests: 0, approvedRequests: 0, todayTrips: 0, bookedToday: 0, routes: 4, schedules: 18, users: 0 }, buses: { active: 9, total: 10, delayed: 0, broken: 0 }, requests: [], upcoming: [], todays: [], topRoutes: [], recent: [], week: [], users: { student: 0, teacher: 0, driver: 3 } };
    return <><div className="dashboard-status">{error}<button className="btn btn-ghost btn-sm" onClick={load}>Retry</button></div>{user.role === 'driver' ? <DriverDashboard d={fallback} user={user}/> : user.role === 'teacher' ? <TeacherDashboard d={fallback} user={user}/> : user.role === 'authority' ? <AuthorityDashboard d={fallback} user={user}/> : user.role === 'admin' ? <StaffDashboard d={fallback} user={user}/> : <RiderDashboard d={fallback} user={user}/>}</>;
  }
  if (d.role === 'driver') return <DriverDashboard d={d} user={user} />;
  if (d.role === 'teacher') return <TeacherDashboard d={d} user={user} />;
  if (d.role === 'authority') return <AuthorityDashboard d={d} user={user} />;
  if (d.role === 'admin') return <StaffDashboard d={d} user={user} />;
  return <RiderDashboard d={d} user={user} />;
}
