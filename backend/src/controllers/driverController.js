import pool from '../config/db.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { httpError } from '../utils/httpError.js';
import { dayName, todayStr } from '../utils/dates.js';
import { broadcast, notifyScheduleRiders } from '../utils/notify.js';

const ACTIVE = "('started','in_progress')";

async function activeTrip(driverId) {
  const [rows] = await pool.query(
    `SELECT t.*, s.route_id, s.direction, s.departure_time, r.name AS route_name, b.bus_number
       FROM trips t JOIN schedules s ON s.id = t.schedule_id JOIN routes r ON r.id = s.route_id JOIN buses b ON b.id = t.bus_id
      WHERE t.driver_id = ? AND t.status IN ${ACTIVE} ORDER BY t.id DESC LIMIT 1`,
    [driverId]
  );
  if (!rows.length) return null;
  const [stops] = await pool.query('SELECT * FROM route_stops WHERE route_id = ? ORDER BY stop_order', [rows[0].route_id]);
  return { ...rows[0], stops };
}

export const overview = asyncHandler(async (req, res) => {
  const [buses] = await pool.query('SELECT * FROM buses WHERE driver_id = ? ORDER BY bus_number', [req.user.id]);
  if (!buses.length) return res.json({ bus: null, buses: [], schedules: [], activeTrip: null, recentTrips: [] });
  const busIds = buses.map(b => b.id);
  const placeholders = busIds.map(() => '?').join(',');
  const today = todayStr();
  const [schedules] = await pool.query(
    `SELECT s.*, r.name AS route_name,
            (SELECT COUNT(*) FROM bookings k WHERE k.schedule_id = s.id AND k.travel_date = ? AND k.status = 'confirmed') AS booked_seats,
            (SELECT t.status FROM trips t WHERE t.schedule_id = s.id AND t.trip_date = ? ORDER BY t.id DESC LIMIT 1) AS today_trip_status
       FROM schedules s JOIN routes r ON r.id = s.route_id
      WHERE s.bus_id IN (${placeholders}) AND FIND_IN_SET(?, s.days_of_week) ORDER BY s.departure_time`,
    [today, today, ...busIds, dayName(today)]
  );
  const [recentTrips] = await pool.query(
    `SELECT t.*, r.name AS route_name, s.departure_time FROM trips t JOIN schedules s ON s.id = t.schedule_id JOIN routes r ON r.id = s.route_id
      WHERE t.driver_id = ? ORDER BY t.id DESC LIMIT 6`,
    [req.user.id]
  );
  res.json({ bus: buses[0], buses, schedules, activeTrip: await activeTrip(req.user.id), recentTrips, today });
});

export const startTrip = asyncHandler(async (req, res) => {
  const { schedule_id } = req.body;
  const [[s]] = await pool.query(
    'SELECT s.*, b.id AS bus_id, b.bus_number, b.driver_id FROM schedules s JOIN buses b ON b.id = s.bus_id WHERE s.id = ?',
    [schedule_id]
  );
  if (!s || s.driver_id !== req.user.id) throw httpError(403, 'This schedule is not assigned to your bus');
  if (s.status === 'cancelled') throw httpError(400, 'This trip is cancelled');
  if (await activeTrip(req.user.id)) throw httpError(409, 'Finish your current trip before starting another');

  const today = todayStr();
  const [r] = await pool.query('INSERT INTO trips (schedule_id, bus_id, driver_id, trip_date) VALUES (?,?,?,?)', [s.id, s.bus_id, req.user.id, today]);
  const [stops] = await pool.query('SELECT * FROM route_stops WHERE route_id = ? ORDER BY stop_order', [s.route_id]);
  const first = s.direction === 'from_campus' ? stops[stops.length - 1] : stops[0];
  await pool.query("UPDATE buses SET current_status='on_trip', lat=COALESCE(?, lat), lng=COALESCE(?, lng), speed=0, last_location_at=NOW() WHERE id=?", [first?.lat ?? null, first?.lng ?? null, s.bus_id]);
  await notifyScheduleRiders(s.id, today, { title: `${s.bus_number} has started`, message: 'Your bus is on the way. Track it live from the Live map.', type: 'info', createdBy: req.user.id });
  res.status(201).json({ activeTrip: await activeTrip(req.user.id) });
});

export const updateTrip = asyncHandler(async (req, res) => {
  const [[trip]] = await pool.query(`SELECT t.*, b.bus_number, s.route_id FROM trips t JOIN buses b ON b.id = t.bus_id JOIN schedules s ON s.id = t.schedule_id WHERE t.id = ? AND t.driver_id = ?`, [req.params.id, req.user.id]);
  if (!trip) throw httpError(404, 'Trip not found');
  if (!['started', 'in_progress'].includes(trip.status)) throw httpError(400, 'This trip has already ended');

  const next = {
    status: req.body.status ?? trip.status,
    delay_minutes: req.body.delay_minutes ?? trip.delay_minutes,
    stops_reached: req.body.stops_reached ?? trip.stops_reached,
    notes: req.body.notes ?? trip.notes,
  };
  if (!['started', 'in_progress', 'completed', 'cancelled'].includes(next.status)) throw httpError(400, 'Invalid trip status');
  next.delay_minutes = Math.max(0, Math.min(180, Number(next.delay_minutes) || 0));
  next.stops_reached = Math.max(0, Number(next.stops_reached) || 0);
  const ended = ['completed', 'cancelled'].includes(next.status);

  await pool.query('UPDATE trips SET status=?, delay_minutes=?, stops_reached=?, notes=?, ended_at=? WHERE id=?', [
    next.status, next.delay_minutes, next.stops_reached, next.notes || null, ended ? new Date() : null, trip.id,
  ]);
  const busState = ended ? 'idle' : next.delay_minutes > 0 ? 'delayed' : 'on_trip';
  await pool.query(ended ? 'UPDATE buses SET current_status=?, speed=0 WHERE id=?' : 'UPDATE buses SET current_status=? WHERE id=?', [busState, trip.bus_id]);

  const payloadBase = { createdBy: req.user.id };
  if (next.status === 'cancelled') {
    const msg = `${trip.bus_number} trip was cancelled by the driver.${next.notes ? ' ' + next.notes : ''}`;
    await notifyScheduleRiders(trip.schedule_id, trip.trip_date, { title: 'Trip cancelled', message: msg, type: 'cancellation', ...payloadBase });
    await broadcast({ title: 'Trip cancelled', message: msg, type: 'cancellation', targetRole: 'admin', ...payloadBase });
  } else if (next.delay_minutes > trip.delay_minutes) {
    const msg = `${trip.bus_number} is running ${next.delay_minutes} min late.${next.notes ? ' ' + next.notes : ''}`;
    await notifyScheduleRiders(trip.schedule_id, trip.trip_date, { title: 'Bus delayed', message: msg, type: 'delay', ...payloadBase });
    await broadcast({ title: 'Bus delayed', message: msg, type: 'delay', targetRole: 'admin', ...payloadBase });
  } else if (next.status === 'completed') {
    await notifyScheduleRiders(trip.schedule_id, trip.trip_date, { title: 'Trip completed', message: `${trip.bus_number} has reached its destination.`, type: 'info', ...payloadBase });
  }
  res.json({ activeTrip: await activeTrip(req.user.id) });
});

export const updateBusStatus = asyncHandler(async (req, res) => {
  const { current_status, note, bus_id } = req.body;
  if (!['idle', 'on_trip', 'delayed', 'breakdown'].includes(current_status)) throw httpError(400, 'Invalid bus status');
  const [[bus]] = await pool.query('SELECT * FROM buses WHERE id = ? AND driver_id = ?', [bus_id, req.user.id]);
  if (!bus) throw httpError(404, 'No bus is assigned to you');
  await pool.query('UPDATE buses SET current_status = ? WHERE id = ?', [current_status, bus.id]);
  if (current_status === 'breakdown') {
    const msg = `${bus.bus_number} reported a breakdown.${note ? ' ' + note : ''}`;
    await broadcast({ title: 'Bus breakdown', message: msg, type: 'alert', targetRole: 'admin', createdBy: req.user.id });
    const trip = await activeTrip(req.user.id);
    if (trip) await notifyScheduleRiders(trip.schedule_id, trip.trip_date, { title: 'Bus breakdown', message: msg, type: 'alert', createdBy: req.user.id });
  }
  res.json({ message: 'Bus status updated' });
});

export const updateLocation = asyncHandler(async (req, res) => {
  const lat = Number(req.body.lat);
  const lng = Number(req.body.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) throw httpError(400, 'Invalid location');
  const speed = Math.max(0, Math.min(150, Number(req.body.speed) || 0));
  const busId = Number(req.body.bus_id);
  if (!Number.isInteger(busId)) throw httpError(400, 'A bus must be selected');
  const [r] = await pool.query('UPDATE buses SET lat=?, lng=?, speed=?, last_location_at=NOW() WHERE id=? AND driver_id=?', [lat, lng, speed, busId, req.user.id]);
  if (!r.affectedRows) throw httpError(404, 'No bus is assigned to you');
  res.json({ ok: true });
});
