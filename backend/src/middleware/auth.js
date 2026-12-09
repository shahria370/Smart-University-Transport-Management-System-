import jwt from 'jsonwebtoken';
import pool from '../config/db.js';

const JWT_SECRET = process.env.JWT_SECRET || 'sutms-local-development-secret-change-me';

export async function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Please log in to continue' });
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const [rows] = await pool.query('SELECT id, name, email, role, status FROM users WHERE id = ?', [payload.id]);
    if (!rows.length || rows[0].status !== 'active') return res.status(401).json({ message: 'Your account is not active' });
    req.user = rows[0];
    next();
  } catch {
    res.status(401).json({ message: 'Your session has expired. Please log in again' });
  }
}
