import pool from '../config/db.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { httpError } from '../utils/httpError.js';

const VALID_STATUSES = ['pending', 'approved', 'rejected'];

export const createRequest = asyncHandler(async (req, res) => {
  const { requested_date, preferred_time, destination, passengers, purpose, note = '' } = req.body;
  const count = Number(passengers);
  if (!requested_date || !preferred_time || !destination?.trim() || !purpose?.trim()) throw httpError(400, 'Date, time, destination and purpose are required');
  if (!Number.isInteger(count) || count < 1 || count > 50) throw httpError(400, 'Passengers must be between 1 and 50');
  const [r] = await pool.query(
    'INSERT INTO transport_requests (teacher_id, requested_date, preferred_time, destination, passengers, purpose, note) VALUES (?,?,?,?,?,?,?)',
    [req.user.id, requested_date, preferred_time, destination.trim(), count, purpose.trim(), note.trim() || null]
  );
  const [[request]] = await pool.query('SELECT * FROM transport_requests WHERE id = ?', [r.insertId]);
  res.status(201).json({ request });
});

export const myRequests = asyncHandler(async (req, res) => {
  const [requests] = await pool.query('SELECT * FROM transport_requests WHERE teacher_id = ? ORDER BY id DESC', [req.user.id]);
  res.json({ requests });
});

export const listRequests = asyncHandler(async (req, res) => {
  const [requests] = await pool.query(`SELECT tr.*, u.name AS teacher_name, u.email AS teacher_email, u.department
    FROM transport_requests tr JOIN users u ON u.id = tr.teacher_id ORDER BY tr.status='pending' DESC, tr.requested_date ASC, tr.id DESC LIMIT 300`);
  res.json({ requests });
});

export const decideRequest = asyncHandler(async (req, res) => {
  const { status, note = '' } = req.body;
  if (!VALID_STATUSES.includes(status) || status === 'pending') throw httpError(400, 'Choose approved or rejected');
  const [r] = await pool.query('UPDATE transport_requests SET status=?, note=? WHERE id=?', [status, note.trim() || null, req.params.id]);
  if (!r.affectedRows) throw httpError(404, 'Request not found');
  const [[request]] = await pool.query('SELECT * FROM transport_requests WHERE id=?', [req.params.id]);
  res.json({ request });
});
