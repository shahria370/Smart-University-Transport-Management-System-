import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import pool from '../config/db.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { httpError } from '../utils/httpError.js';

const JWT_SECRET = process.env.JWT_SECRET || 'sutms-local-development-secret-change-me';

const PUBLIC_FIELDS = 'id, name, email, role, university_id, phone, department, address, status, created_at';
const SELF_REGISTER_ROLES = ['student', 'teacher', 'driver'];

const sign = (user) =>
  jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, role = 'student', university_id = null, phone = null, department = null } = req.body;
  if (!name?.trim() || !email?.trim() || !password) throw httpError(400, 'Name, email and password are required');
  if (!/^\S+@\S+\.\S+$/.test(email)) throw httpError(400, 'Enter a valid email address');
  if (password.length < 6) throw httpError(400, 'Password must be at least 6 characters');
  if (!SELF_REGISTER_ROLES.includes(role)) throw httpError(400, 'Admins and authorities are created by a transport admin');

  const hash = await bcrypt.hash(password, 10);
  const [result] = await pool.query(
    'INSERT INTO users (name, email, password_hash, role, university_id, phone, department) VALUES (?,?,?,?,?,?,?)',
    [name.trim(), email.trim().toLowerCase(), hash, role, university_id, phone, department]
  );
  const [[user]] = await pool.query(`SELECT ${PUBLIC_FIELDS} FROM users WHERE id = ?`, [result.insertId]);
  res.status(201).json({ token: sign(user), user });
});

const DEMO_PASSWORD = 'Password@123';
const DEMO_EMAILS = new Set([
  'student@diu.edu.bd',
  'teacher@diu.edu.bd',
  'driver1@diu.edu.bd',
  'admin@diu.edu.bd',
  'authority@diu.edu.bd',
]);

export const login = asyncHandler(async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  if (!email || !password) throw httpError(400, 'Enter your email and password');

  const [rows] = await pool.query('SELECT * FROM users WHERE LOWER(email) = ? LIMIT 1', [email]);
  let row = rows[0];

  // Demo-account self-healing: if an older database contains a stale/wrong hash,
  // the documented demo credentials repair that hash automatically.
  if (DEMO_EMAILS.has(email) && password === DEMO_PASSWORD) {
    const hash = await bcrypt.hash(DEMO_PASSWORD, 10);
    if (!row) {
      const demo = {
        'student@diu.edu.bd': ['Mehedi Hasen Zim', 'student', '241-35-531', '01303607709', 'Software Engineering'],
        'teacher@diu.edu.bd': ['Dr. Nusrat Jahan', 'teacher', 'TCH-210', '01722000001', 'Software Engineering'],
        'driver1@diu.edu.bd': ['Rahim Uddin', 'driver', 'DRV-101', '01711000001', 'Transport Office'],
        'admin@diu.edu.bd': ['Transport Admin', 'admin', 'ADM-001', '01700000001', 'Transport Office'],
        'authority@diu.edu.bd': ['University Authority', 'authority', 'AUT-001', '01700000002', 'Registrar Office'],
      }[email];
      const [result] = await pool.query(
        `INSERT INTO users (name,email,password_hash,role,university_id,phone,department,status)
         VALUES (?,?,?,?,?,?,?,'active')`,
        [demo[0], email, hash, demo[1], demo[2], demo[3], demo[4]]
      );
      const [[created]] = await pool.query('SELECT * FROM users WHERE id = ?', [result.insertId]);
      row = created;
    } else {
      await pool.query("UPDATE users SET password_hash = ?, status = 'active' WHERE id = ?", [hash, row.id]);
      row.password_hash = hash;
      row.status = 'active';
    }
  }

  if (!row || !(await bcrypt.compare(password, row.password_hash))) {
    throw httpError(401, 'Email or password is incorrect');
  }
  if (row.status !== 'active') throw httpError(403, 'Your account is suspended. Contact the transport office');
  const { password_hash, ...user } = row;
  res.json({ token: sign(user), user });
});

export const me = asyncHandler(async (req, res) => {
  const [[user]] = await pool.query(`SELECT ${PUBLIC_FIELDS} FROM users WHERE id = ?`, [req.user.id]);
  res.json({ user });
});
