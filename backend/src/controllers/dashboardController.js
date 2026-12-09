import pool from '../config/db.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { addDays, dayName, todayStr } from '../utils/dates.js';

const unreadFor = async (user) => {
  const [[row]] = await pool.query(
    `SELECT COUNT(*) AS c FROM notifications n
      LEFT JOIN notification_reads r ON r.notification_id = n.id AND r.user_id = ?
      WHERE (n.user_id = ? OR (n.user_id IS NULL AND (n.target_role IS NULL OR n.target_role = ?))) AND r.notification_id IS NULL`,
    [user.id, user.id, user.role]
  );
  return row.c;
};

export const dashboard = asyncHandler(async (req, res) => {
  const { role, id } = req.user;
  const today = todayStr();
  const unread = await unreadFor(req.user);
  const [[live]] = await pool.query("SELECT COUNT(*) AS c FROM trips WHERE status IN ('started','in_progress')");

  if (role === 'student') {
    const [upcoming] = await pool.query(
      `SELECT k.id, k.travel_date, k.seat_number, s.departure_time, s.direction, b.bus_number, r.name AS route_name, p.stop_name AS pickup_name, d.stop_name AS dropoff_name
         FROM bookings k JOIN schedules s ON s.id = k.schedule_id JOIN buses b ON b.id = s.bus_id JOIN routes r ON r.id = s.route_id
         LEFT JOIN route_stops p ON p.id = k.pickup_stop_id LEFT JOIN route_stops d ON d.id = k.dropoff_stop_id
        WHERE k.user_id = ? AND k.status = 'confirmed' AND k.travel_date >= ? ORDER BY k.travel_date, s.departure_time LIMIT 5`,
      [id, today]
    );
    const [[past]] = await pool.query("SELECT COUNT(*) AS c FROM bookings WHERE user_id = ? AND status='confirmed' AND travel_date < ?", [id, today]);
    const [[todayRuns]] = await pool.query('SELECT COUNT(*) AS c FROM schedules WHERE FIND_IN_SET(?, days_of_week) AND status <> ?', [dayName(today), 'cancelled']);
    return res.json({ role, unread, upcoming, stats: { upcoming: upcoming.length, completed: past.c, liveTrips: live.c, todayRuns: todayRuns.c } });
  }

  if (role === 'teacher') {
    const [requests] = await pool.query(
      `SELECT id, requested_date, preferred_time, destination, passengers, purpose, status, note
         FROM transport_requests WHERE teacher_id = ? ORDER BY id DESC LIMIT 5`, [id]
    );
    const [[requestStats]] = await pool.query(
      `SELECT COUNT(*) AS totalRequests, SUM(status='approved') AS approvedRequests, SUM(status='pending') AS pendingRequests
         FROM transport_requests WHERE teacher_id = ?`, [id]
    );
    return res.json({ role, unread, requests, pendingRequests: Number(requestStats.pendingRequests || 0), stats: { totalRequests: Number(requestStats.totalRequests || 0), approvedRequests: Number(requestStats.approvedRequests || 0) } });
  }

  if (role === 'driver') {
    const [[bus]] = await pool.query('SELECT * FROM buses WHERE driver_id = ? LIMIT 1', [id]);
    let todays = [];
    if (bus) {
      [todays] = await pool.query(
        `SELECT s.id, s.departure_time, s.arrival_time, s.direction, r.name AS route_name,
                (SELECT COUNT(*) FROM bookings k WHERE k.schedule_id = s.id AND k.travel_date = ? AND k.status='confirmed') AS booked_seats
           FROM schedules s JOIN routes r ON r.id = s.route_id WHERE s.bus_id = ? AND FIND_IN_SET(?, s.days_of_week) ORDER BY s.departure_time`,
        [today, bus.id, dayName(today)]
      );
    }
    const [[done]] = await pool.query("SELECT COUNT(*) AS c FROM trips WHERE driver_id = ? AND status = 'completed'", [id]);
    return res.json({ role, unread, bus: bus || null, todays, stats: { todayTrips: todays.length, completed: done.c, liveTrips: live.c } });
  }

  // admin + authority
  const [roleCounts] = await pool.query('SELECT role, COUNT(*) AS c FROM users GROUP BY role');
  const [[buses]] = await pool.query("SELECT COUNT(*) AS total, SUM(status='active') AS active, SUM(current_status='delayed') AS delayed, SUM(current_status='breakdown') AS broken FROM buses");
  const [[routes]] = await pool.query('SELECT COUNT(*) AS c FROM routes');
  const [[bookedToday]] = await pool.query("SELECT COUNT(*) AS c FROM bookings WHERE travel_date = ? AND status='confirmed'", [today]);
  const [[scheduleCount]] = await pool.query('SELECT COUNT(*) AS c FROM schedules');
  const [[userCount]] = await pool.query('SELECT COUNT(*) AS c FROM users');
  const [week] = await pool.query(
    "SELECT travel_date AS day, COUNT(*) AS c FROM bookings WHERE status='confirmed' AND travel_date BETWEEN ? AND ? GROUP BY travel_date ORDER BY travel_date",
    [addDays(today, -6), today]
  );
  const [topRoutes] = await pool.query(
    `SELECT r.name, COUNT(*) AS c FROM bookings k JOIN schedules s ON s.id = k.schedule_id JOIN routes r ON r.id = s.route_id
      WHERE k.status='confirmed' AND k.travel_date >= ? GROUP BY r.id, r.name ORDER BY c DESC LIMIT 5`,
    [addDays(today, -30)]
  );
  const [recent] = await pool.query(
    `SELECT k.id, k.travel_date, k.seat_number, k.created_at, u.name AS user_name, u.role AS user_role, b.bus_number, r.name AS route_name
       FROM bookings k JOIN users u ON u.id = k.user_id JOIN schedules s ON s.id = k.schedule_id JOIN buses b ON b.id = s.bus_id JOIN routes r ON r.id = s.route_id
      WHERE k.status='confirmed' ORDER BY k.id DESC LIMIT 6`
  );
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = addDays(today, -i);
    days.push({ day: d, c: week.find((w) => w.day === d)?.c || 0 });
  }
  res.json({
    role, unread,
    users: Object.fromEntries(roleCounts.map((r) => [r.role, r.c])),
    buses: { total: buses.total, active: Number(buses.active || 0), delayed: Number(buses.delayed || 0), broken: Number(buses.broken || 0) },
    stats: { routes: routes.c, bookedToday: bookedToday.c, liveTrips: live.c, schedules: scheduleCount.c, users: userCount.c },
    week: days, topRoutes, recent,
  });
});
