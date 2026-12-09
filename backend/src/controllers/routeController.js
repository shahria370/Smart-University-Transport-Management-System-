import pool from '../config/db.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { httpError } from '../utils/httpError.js';

async function withStops(routes) {
  if (!routes.length) return routes;
  const [stops] = await pool.query('SELECT * FROM route_stops WHERE route_id IN (?) ORDER BY route_id, stop_order', [routes.map((r) => r.id)]);
  return routes.map((r) => ({ ...r, stops: stops.filter((s) => s.route_id === r.id) }));
}

function clean(body) {
  const { name, start_point, end_point, distance_km = 0, description = null, stops = [] } = body;
  if (!name?.trim() || !start_point?.trim() || !end_point?.trim()) throw httpError(400, 'Route name, start and end are required');
  if (!Array.isArray(stops) || stops.length < 2) throw httpError(400, 'Add at least two stops');
  if (stops.some((s) => !s.stop_name?.trim())) throw httpError(400, 'Every stop needs a name');
  return { name: name.trim(), start_point: start_point.trim(), end_point: end_point.trim(), distance_km: Number(distance_km) || 0, description, stops };
}

async function saveStops(conn, routeId, stops) {
  await conn.query('DELETE FROM route_stops WHERE route_id = ?', [routeId]);
  const values = stops.map((s, i) => [routeId, s.stop_name.trim(), i + 1, s.lat === '' ? null : s.lat ?? null, s.lng === '' ? null : s.lng ?? null, Number(s.arrival_offset_min) || 0]);
  await conn.query('INSERT INTO route_stops (route_id, stop_name, stop_order, lat, lng, arrival_offset_min) VALUES ?', [values]);
}

export const listRoutes = asyncHandler(async (_req, res) => {
  const [routes] = await pool.query('SELECT * FROM routes ORDER BY name');
  res.json({ routes: await withStops(routes) });
});

export const getRoute = asyncHandler(async (req, res) => {
  const [routes] = await pool.query('SELECT * FROM routes WHERE id = ?', [req.params.id]);
  if (!routes.length) throw httpError(404, 'Route not found');
  res.json({ route: (await withStops(routes))[0] });
});

export const createRoute = asyncHandler(async (req, res) => {
  const r = clean(req.body);
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [ins] = await conn.query('INSERT INTO routes (name, start_point, end_point, distance_km, description) VALUES (?,?,?,?,?)', [
      r.name, r.start_point, r.end_point, r.distance_km, r.description,
    ]);
    await saveStops(conn, ins.insertId, r.stops);
    await conn.commit();
    const [routes] = await pool.query('SELECT * FROM routes WHERE id = ?', [ins.insertId]);
    res.status(201).json({ route: (await withStops(routes))[0] });
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
});

export const updateRoute = asyncHandler(async (req, res) => {
  const r = clean(req.body);
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [upd] = await conn.query('UPDATE routes SET name=?, start_point=?, end_point=?, distance_km=?, description=? WHERE id=?', [
      r.name, r.start_point, r.end_point, r.distance_km, r.description, req.params.id,
    ]);
    if (!upd.affectedRows) throw httpError(404, 'Route not found');
    await saveStops(conn, req.params.id, r.stops);
    await conn.commit();
    const [routes] = await pool.query('SELECT * FROM routes WHERE id = ?', [req.params.id]);
    res.json({ route: (await withStops(routes))[0] });
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
});

export const deleteRoute = asyncHandler(async (req, res) => {
  const [r] = await pool.query('DELETE FROM routes WHERE id = ?', [req.params.id]);
  if (!r.affectedRows) throw httpError(404, 'Route not found');
  res.json({ message: 'Route removed' });
});
