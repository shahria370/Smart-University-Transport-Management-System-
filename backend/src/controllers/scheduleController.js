import pool from '../config/db.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { httpError } from '../utils/httpError.js';
import { dayName, isValidDate, todayStr } from '../utils/dates.js';
import { notifyUsers } from '../utils/notify.js';

const DAY_LIST = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const listSchedules = asyncHandler(async (req, res) => {
  const date = isValidDate(req.query.date) ? req.query.date : todayStr();
  const where = ['1=1'];
  const params = [date];
  if (req.query.route_id) { where.push('s.route_id = ?'); params.push(req.query.route_id); }
  if (req.query.date) { where.push('FIND_IN_SET(?, s.days_of_week)'); params.push(dayName(date)); }
  if (req.query.mine === '1' && req.user.role === 'driver') { where.push('b.driver_id = ?'); params.push(req.user.id); }
  const [rows] = await pool.query(
    `SELECT s.*, b.bus_number, b.name AS bus_name, b.capacity, b.status AS bus_status,
            r.name AS route_name, r.start_point, r.end_point,
            u.name AS driver_name, u.phone AS driver_phone,
            (b.capacity - (SELECT COUNT(*) FROM bookings k WHERE k.schedule_id = s.id AND k.travel_date = ? AND k.status = 'confirmed')) AS available_seats
       FROM schedules s
       JOIN buses b ON b.id = s.bus_id
       JOIN routes r ON r.id = s.route_id
       LEFT JOIN users u ON u.id = b.driver_id
      WHERE ${where.join(' AND ')}
      ORDER BY s.departure_time, b.bus_number`,
    params
  );
  res.json({ date, schedules: rows });
});

export const seatMap = asyncHandler(async (req, res) => {
  const date = req.query.date;
  if (!isValidDate(date)) throw httpError(400, 'Choose a valid travel date');
  const [[s]] = await pool.query(
    'SELECT s.days_of_week, s.status, b.capacity FROM schedules s JOIN buses b ON b.id = s.bus_id WHERE s.id = ?',
    [req.params.id]
  );
  if (!s) throw httpError(404, 'Schedule not found');
  const params = [req.params.id, date];
  let exclude = '';
  if (req.query.exclude_booking) { exclude = ' AND id <> ?'; params.push(req.query.exclude_booking); }
  const [rows] = await pool.query(
    `SELECT seat_number FROM bookings WHERE schedule_id = ? AND travel_date = ? AND status = 'confirmed'${exclude}`,
    params
  );
  res.json({
    capacity: s.capacity,
    taken: rows.map((r) => r.seat_number),
    operates: s.days_of_week.split(',').includes(dayName(date)),
    status: s.status,
  });
});

function clean(body) {
  const { bus_id, route_id, direction = 'to_campus', departure_time, arrival_time, days_of_week, status = 'scheduled', note = null } = body;
  if (!bus_id || !route_id) throw httpError(400, 'Choose a bus and a route');
  if (!/^\d{2}:\d{2}(:\d{2})?$/.test(departure_time || '') || !/^\d{2}:\d{2}(:\d{2})?$/.test(arrival_time || '')) throw httpError(400, 'Enter departure and arrival times');
  const days = (Array.isArray(days_of_week) ? days_of_week : String(days_of_week || '').split(',')).filter((d) => DAY_LIST.includes(d));
  if (!days.length) throw httpError(400, 'Select at least one operating day');
  if (!['to_campus', 'from_campus'].includes(direction)) throw httpError(400, 'Invalid direction');
  if (!['scheduled', 'delayed', 'cancelled'].includes(status)) throw httpError(400, 'Invalid status');
  return { bus_id, route_id, direction, departure_time, arrival_time, days: DAY_LIST.filter((d) => days.includes(d)).join(','), status, note: note || null };
}

const SELECT_ONE = `SELECT s.*, b.bus_number, b.capacity, r.name AS route_name FROM schedules s
  JOIN buses b ON b.id = s.bus_id JOIN routes r ON r.id = s.route_id WHERE s.id = ?`;

export const createSchedule = asyncHandler(async (req, res) => {
  const s = clean(req.body);
  const [r] = await pool.query(
    'INSERT INTO schedules (bus_id, route_id, direction, departure_time, arrival_time, days_of_week, status, note) VALUES (?,?,?,?,?,?,?,?)',
    [s.bus_id, s.route_id, s.direction, s.departure_time, s.arrival_time, s.days, s.status, s.note]
  );
  const [[schedule]] = await pool.query(SELECT_ONE, [r.insertId]);
  res.status(201).json({ schedule });
});

export const updateSchedule = asyncHandler(async (req, res) => {
  const s = clean(req.body);
  const [[before]] = await pool.query('SELECT status, departure_time FROM schedules WHERE id = ?', [req.params.id]);
  if (!before) throw httpError(404, 'Schedule not found');
  await pool.query(
    'UPDATE schedules SET bus_id=?, route_id=?, direction=?, departure_time=?, arrival_time=?, days_of_week=?, status=?, note=? WHERE id=?',
    [s.bus_id, s.route_id, s.direction, s.departure_time, s.arrival_time, s.days, s.status, s.note, req.params.id]
  );
  const [[schedule]] = await pool.query(SELECT_ONE, [req.params.id]);

  // Tell upcoming riders when a trip is cancelled, delayed or moved.
  const changed = before.status !== s.status || before.departure_time.slice(0, 5) !== s.departure_time.slice(0, 5);
  if (changed) {
    const [riders] = await pool.query(
      "SELECT DISTINCT user_id FROM bookings WHERE schedule_id = ? AND travel_date >= ? AND status = 'confirmed'",
      [req.params.id, todayStr()]
    );
    const type = s.status === 'cancelled' ? 'cancellation' : s.status === 'delayed' ? 'delay' : 'route_change';
    const what = s.status === 'cancelled' ? 'has been cancelled' : s.status === 'delayed' ? 'is delayed' : 'has a schedule change';
    await notifyUsers(riders.map((x) => x.user_id), {
      title: `${schedule.bus_number} ${what}`,
      message: `${schedule.route_name} (${s.departure_time.slice(0, 5)}) ${what}.${s.note ? ' ' + s.note : ''}`,
      type,
      createdBy: req.user.id,
    });
  }
  res.json({ schedule });
});

export const deleteSchedule = asyncHandler(async (req, res) => {
  const [r] = await pool.query('DELETE FROM schedules WHERE id = ?', [req.params.id]);
  if (!r.affectedRows) throw httpError(404, 'Schedule not found');
  res.json({ message: 'Schedule removed' });
});
