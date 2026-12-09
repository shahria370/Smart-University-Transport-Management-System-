import bcrypt from 'bcryptjs';
import pool from '../config/db.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { httpError } from '../utils/httpError.js';

const FIELDS = 'id, name, email, role, university_id, phone, department, address, status, created_at';

export const getProfile = asyncHandler(async (req, res) => {
  const [[user]] = await pool.query(`SELECT ${FIELDS} FROM users WHERE id = ?`, [req.user.id]);
  res.json({ user });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone, department, address, university_id } = req.body;
  if (!name?.trim()) throw httpError(400, 'Name is required');
  await pool.query('UPDATE users SET name=?, phone=?, department=?, address=?, university_id=? WHERE id=?', [
    name.trim(), phone || null, department || null, address || null, university_id || null, req.user.id,
  ]);
  const [[user]] = await pool.query(`SELECT ${FIELDS} FROM users WHERE id = ?`, [req.user.id]);
  res.json({ user });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { current_password, new_password } = req.body;
  if (!current_password || !new_password) throw httpError(400, 'Enter your current and new password');
  if (new_password.length < 6) throw httpError(400, 'New password must be at least 6 characters');
  const [[row]] = await pool.query('SELECT password_hash FROM users WHERE id = ?', [req.user.id]);
  if (!(await bcrypt.compare(current_password, row.password_hash))) throw httpError(400, 'Current password is incorrect');
  await pool.query('UPDATE users SET password_hash = ? WHERE id = ?', [await bcrypt.hash(new_password, 10), req.user.id]);
  res.json({ message: 'Password updated' });
});
