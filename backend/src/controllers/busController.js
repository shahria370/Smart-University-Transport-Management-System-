import pool from '../config/db.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { httpError } from '../utils/httpError.js';

const SELECT = `SELECT b.*, u.name AS driver_name, u.phone AS driver_phone, u.email AS driver_email
  FROM buses b LEFT JOIN users u ON u.id = b.driver_id`;

async function checkDriver(driverId) {
  if (!driverId) return null;
  const [rows] = await pool.query("SELECT id FROM users WHERE id = ? AND role = 'driver'", [driverId]);
  if (!rows.length) throw httpError(400, 'Selected driver does not exist');
  return driverId;
}

function clean(body) {
  const { bus_number, name, capacity, status = 'active' } = body;
  if (!bus_number?.trim() || !name?.trim()) throw httpError(400, 'Bus number and name are required');
  const cap = Number(capacity);
  if (!Number.isInteger(cap) || cap < 4 || cap > 80) throw httpError(400, 'Capacity must be between 4 and 80 seats');
  if (!['active', 'maintenance', 'inactive'].includes(status)) throw httpError(400, 'Invalid bus status');
  return { bus_number: bus_number.trim(), name: name.trim(), capacity: cap, status };
}

export const listBuses = asyncHandler(async (_req, res) => {
  const [rows] = await pool.query(`${SELECT} ORDER BY b.bus_number`);
  res.json({ buses: rows });
});

export const createBus = asyncHandler(async (req, res) => {
  const b = clean(req.body);
  const driverId = await checkDriver(req.body.driver_id);
  const [r] = await pool.query('INSERT INTO buses (bus_number, name, capacity, status, driver_id) VALUES (?,?,?,?,?)', [
    b.bus_number, b.name, b.capacity, b.status, driverId,
  ]);
  const [[bus]] = await pool.query(`${SELECT} WHERE b.id = ?`, [r.insertId]);
  res.status(201).json({ bus });
});

export const updateBus = asyncHandler(async (req, res) => {
  const b = clean(req.body);
  const driverId = await checkDriver(req.body.driver_id);
  const [r] = await pool.query('UPDATE buses SET bus_number=?, name=?, capacity=?, status=?, driver_id=? WHERE id=?', [
    b.bus_number, b.name, b.capacity, b.status, driverId, req.params.id,
  ]);
  if (!r.affectedRows) throw httpError(404, 'Bus not found');
  const [[bus]] = await pool.query(`${SELECT} WHERE b.id = ?`, [req.params.id]);
  res.json({ bus });
});

export const deleteBus = asyncHandler(async (req, res) => {
  const [r] = await pool.query('DELETE FROM buses WHERE id = ?', [req.params.id]);
  if (!r.affectedRows) throw httpError(404, 'Bus not found');
  res.json({ message: 'Bus removed' });
});
