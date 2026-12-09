import pool from '../config/db.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { httpError } from '../utils/httpError.js';
import { addDays, dayName, isValidDate, nowTimeStr, todayStr } from '../utils/dates.js';
import { notifyUsers } from '../utils/notify.js';

const BOOKING_WINDOW_DAYS = 14;

const BOOKING_SELECT = `SELECT k.*, s.departure_time, s.arrival_time, s.direction, s.status AS schedule_status,
    b.bus_number, b.name AS bus_name, r.name AS route_name, r.id AS route_id,
    p.stop_name AS pickup_name, d.stop_name AS dropoff_name,
    u.name AS user_name, u.email AS user_email, u.role AS user_role, u.university_id
  FROM bookings k
  JOIN schedules s ON s.id = k.schedule_id
  JOIN buses b ON b.id = s.bus_id
  JOIN routes r ON r.id = s.route_id
  JOIN users u ON u.id = k.user_id
  LEFT JOIN route_stops p ON p.id = k.pickup_stop_id
  LEFT JOIN route_stops d ON d.id = k.dropoff_stop_id`;

// Locks the schedule row, then checks every booking rule so two people can never get the same seat.
async function validate(conn, { userId, scheduleId, date, seat, pickup, dropoff, excludeId = 0 }) {
  if (!isValidDate(date)) throw httpError(400, 'Choose a valid travel date');
  const today = todayStr();
  if (date < today) throw httpError(400, 'You cannot book a date in the past');
  if (date > addDays(today, BOOKING_WINDOW_DAYS)) throw httpError(400, `Bookings open up to ${BOOKING_WINDOW_DAYS} days ahead`);

  const [rows] = await conn.query(
    'SELECT s.*, b.capacity, b.status AS bus_status FROM schedules s JOIN buses b ON b.id = s.bus_id WHERE s.id = ? FOR UPDATE',
    [scheduleId]
  );
  const s = rows[0];
  if (!s) throw httpError(404, 'Schedule not found');
  if (s.status === 'cancelled') throw httpError(400, 'This trip is cancelled');
  if (s.bus_status !== 'active') throw httpError(400, 'This bus is not in service');
  if (!s.days_of_week.split(',').includes(dayName(date))) throw httpError(400, `This bus does not run on ${dayName(date)}`);
  if (date === today && s.departure_time <= nowTimeStr()) throw httpError(400, 'This trip has already departed');

  const seatNo = Number(seat);
  if (!Number.isInteger(seatNo) || seatNo < 1 || seatNo > s.capacity) throw httpError(400, `Pick a seat between 1 and ${s.capacity}`);

  const [taken] = await conn.query(
    "SELECT id FROM bookings WHERE schedule_id=? AND travel_date=? AND seat_number=? AND status='confirmed' AND id<>?",
    [scheduleId, date, seatNo, excludeId]
  );
  if (taken.length) throw httpError(409, `Seat ${seatNo} was just taken. Pick another seat`);

  const [dupe] = await conn.query(
    "SELECT id FROM bookings WHERE user_id=? AND schedule_id=? AND travel_date=? AND status='confirmed' AND id<>?",
    [userId, scheduleId, date, excludeId]
  );
  if (dupe.length) throw httpError(409, 'You already have a seat on this trip');

  if (!pickup || !dropoff || Number(pickup) === Number(dropoff)) throw httpError(400, 'Choose different pickup and drop-off stops');
  const [stops] = await conn.query('SELECT id FROM route_stops WHERE route_id = ? AND id IN (?, ?)', [s.route_id, pickup, dropoff]);
  if (stops.length !== 2) throw httpError(400, 'Selected stops do not belong to this route');
  return { schedule: s, seatNo };
}

export const createBooking = asyncHandler(async (req, res) => {
  const { schedule_id, travel_date, seat_number, pickup_stop_id, dropoff_stop_id } = req.body;
  const conn = await pool.getConnection();
  let id;
  try {
    await conn.beginTransaction();
    const { seatNo, schedule } = await validate(conn, {
      userId: req.user.id, scheduleId: schedule_id, date: travel_date, seat: seat_number, pickup: pickup_stop_id, dropoff: dropoff_stop_id,
    });
    const [r] = await conn.query(
      'INSERT INTO bookings (user_id, schedule_id, travel_date, seat_number, pickup_stop_id, dropoff_stop_id) VALUES (?,?,?,?,?,?)',
      [req.user.id, schedule_id, travel_date, seatNo, pickup_stop_id, dropoff_stop_id]
    );
    id = r.insertId;
    await conn.commit();
    await notifyUsers([req.user.id], {
      title: 'Seat confirmed',
      message: `Seat ${seatNo} on ${travel_date} at ${schedule.departure_time.slice(0, 5)} is yours.`,
      type: 'booking',
    });
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
  const [[booking]] = await pool.query(`${BOOKING_SELECT} WHERE k.id = ?`, [id]);
  res.status(201).json({ booking });
});

export const myBookings = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(`${BOOKING_SELECT} WHERE k.user_id = ? ORDER BY k.travel_date DESC, s.departure_time DESC`, [req.user.id]);
  res.json({ bookings: rows });
});

export const updateBooking = asyncHandler(async (req, res) => {
  const [[existing]] = await pool.query('SELECT * FROM bookings WHERE id = ?', [req.params.id]);
  if (!existing || (existing.user_id !== req.user.id && req.user.role !== 'admin')) throw httpError(404, 'Booking not found');
  if (existing.status !== 'confirmed') throw httpError(400, 'Cancelled bookings cannot be changed');

  const date = req.body.travel_date || existing.travel_date;
  const seat = req.body.seat_number || existing.seat_number;
  const pickup = req.body.pickup_stop_id || existing.pickup_stop_id;
  const dropoff = req.body.dropoff_stop_id || existing.dropoff_stop_id;

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await validate(conn, { userId: existing.user_id, scheduleId: existing.schedule_id, date, seat, pickup, dropoff, excludeId: existing.id });
    await conn.query('UPDATE bookings SET travel_date=?, seat_number=?, pickup_stop_id=?, dropoff_stop_id=? WHERE id=?', [date, seat, pickup, dropoff, existing.id]);
    await conn.commit();
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
  await notifyUsers([existing.user_id], { title: 'Booking updated', message: `Your booking is now seat ${seat} on ${date}.`, type: 'booking' });
  const [[booking]] = await pool.query(`${BOOKING_SELECT} WHERE k.id = ?`, [existing.id]);
  res.json({ booking });
});

export const cancelBooking = asyncHandler(async (req, res) => {
  const [[existing]] = await pool.query('SELECT * FROM bookings WHERE id = ?', [req.params.id]);
  if (!existing || (existing.user_id !== req.user.id && req.user.role !== 'admin')) throw httpError(404, 'Booking not found');
  if (existing.status === 'cancelled') throw httpError(400, 'This booking is already cancelled');
  await pool.query("UPDATE bookings SET status = 'cancelled' WHERE id = ?", [existing.id]);
  await notifyUsers([existing.user_id], {
    title: 'Booking cancelled',
    message: `Seat ${existing.seat_number} on ${existing.travel_date} was released.${req.user.role === 'admin' ? ' Cancelled by the transport office.' : ''}`,
    type: 'booking',
  });
  res.json({ message: 'Booking cancelled. The seat is available again' });
});

export const listAllBookings = asyncHandler(async (req, res) => {
  const where = ['1=1'];
  const params = [];
  if (req.query.date) { where.push('k.travel_date = ?'); params.push(req.query.date); }
  if (req.query.status) { where.push('k.status = ?'); params.push(req.query.status); }
  if (req.query.search) {
    where.push('(u.name LIKE ? OR u.email LIKE ? OR b.bus_number LIKE ?)');
    const like = `%${req.query.search}%`;
    params.push(like, like, like);
  }
  const [rows] = await pool.query(`${BOOKING_SELECT} WHERE ${where.join(' AND ')} ORDER BY k.travel_date DESC, s.departure_time DESC LIMIT 300`, params);
  res.json({ bookings: rows });
});
