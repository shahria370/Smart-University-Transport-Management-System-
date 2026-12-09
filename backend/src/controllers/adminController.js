import bcrypt from 'bcryptjs';
import pool from '../config/db.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { httpError } from '../utils/httpError.js';

const ROLES = ['student', 'teacher', 'driver', 'admin', 'authority'];
const FIELDS = 'id, name, email, role, university_id, phone, department, address, status, created_at';

export const listUsers = asyncHandler(async (req, res) => {
  const where = ['1=1'];
  const params = [];
  if (req.query.role) { where.push('role = ?'); params.push(req.query.role); }
  if (req.query.search) {
    where.push('(name LIKE ? OR email LIKE ? OR university_id LIKE ?)');
    const like = `%${req.query.search}%`;
    params.push(like, like, like);
  }
  const [users] = await pool.query(`SELECT ${FIELDS} FROM users WHERE ${where.join(' AND ')} ORDER BY created_at DESC LIMIT 300`, params);
  res.json({ users });
});

export const listDrivers = asyncHandler(async (_req, res) => {
  const [drivers] = await pool.query("SELECT id, name, phone FROM users WHERE role = 'driver' AND status = 'active' ORDER BY name");
  res.json({ drivers });
});

export const createUser = asyncHandler(async (req, res) => {
  const { name, email, password, role, university_id, phone, department, address } = req.body;
  if (!name?.trim() || !email?.trim() || !password) throw httpError(400, 'Name, email and password are required');
  if (password.length < 6) throw httpError(400, 'Password must be at least 6 characters');
  if (!ROLES.includes(role)) throw httpError(400, 'Choose a valid role');
  const [r] = await pool.query(
    'INSERT INTO users (name, email, password_hash, role, university_id, phone, department, address) VALUES (?,?,?,?,?,?,?,?)',
    [name.trim(), email.trim().toLowerCase(), await bcrypt.hash(password, 10), role, university_id || null, phone || null, department || null, address || null]
  );
  const [[user]] = await pool.query(`SELECT ${FIELDS} FROM users WHERE id = ?`, [r.insertId]);
  res.status(201).json({ user });
});

export const updateUser = asyncHandler(async (req, res) => {
  const { name, email, password, role, status, university_id, phone, department, address } = req.body;
  if (!name?.trim() || !email?.trim()) throw httpError(400, 'Name and email are required');
  if (!ROLES.includes(role)) throw httpError(400, 'Choose a valid role');
  if (!['active', 'suspended'].includes(status)) throw httpError(400, 'Invalid status');
  if (Number(req.params.id) === req.user.id && (role !== 'admin' || status !== 'active')) throw httpError(400, 'You cannot change your own role or suspend yourself');
  const [r] = await pool.query(
    'UPDATE users SET name=?, email=?, role=?, status=?, university_id=?, phone=?, department=?, address=? WHERE id=?',
    [name.trim(), email.trim().toLowerCase(), role, status, university_id || null, phone || null, department || null, address || null, req.params.id]
  );
  if (!r.affectedRows) throw httpError(404, 'User not found');
  if (password) {
    if (password.length < 6) throw httpError(400, 'Password must be at least 6 characters');
    await pool.query('UPDATE users SET password_hash = ? WHERE id = ?', [await bcrypt.hash(password, 10), req.params.id]);
  }
  const [[user]] = await pool.query(`SELECT ${FIELDS} FROM users WHERE id = ?`, [req.params.id]);
  res.json({ user });
});

export const deleteUser = asyncHandler(async (req, res) => {
  if (Number(req.params.id) === req.user.id) throw httpError(400, 'You cannot delete your own account');
  const [r] = await pool.query('DELETE FROM users WHERE id = ?', [req.params.id]);
  if (!r.affectedRows) throw httpError(404, 'User not found');
  res.json({ message: 'User removed' });
});
