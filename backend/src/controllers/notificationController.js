import pool from '../config/db.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { httpError } from '../utils/httpError.js';
import { broadcast } from '../utils/notify.js';

const VISIBLE = '(n.user_id = ? OR (n.user_id IS NULL AND (n.target_role IS NULL OR n.target_role = ?)))';
const TYPES = ['info', 'delay', 'cancellation', 'route_change', 'alert', 'booking'];
const ROLES = ['student', 'teacher', 'driver', 'admin', 'authority'];

export const listNotifications = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT n.id, n.title, n.message, n.type, n.created_at, (r.notification_id IS NOT NULL) AS is_read
       FROM notifications n
       LEFT JOIN notification_reads r ON r.notification_id = n.id AND r.user_id = ?
      WHERE ${VISIBLE} ORDER BY n.created_at DESC, n.id DESC LIMIT 100`,
    [req.user.id, req.user.id, req.user.role]
  );
  res.json({ notifications: rows.map((r) => ({ ...r, is_read: !!r.is_read })) });
});

export const unreadCount = asyncHandler(async (req, res) => {
  const [[row]] = await pool.query(
    `SELECT COUNT(*) AS count FROM notifications n
      LEFT JOIN notification_reads r ON r.notification_id = n.id AND r.user_id = ?
      WHERE ${VISIBLE} AND r.notification_id IS NULL`,
    [req.user.id, req.user.id, req.user.role]
  );
  res.json({ count: row.count });
});

export const markRead = asyncHandler(async (req, res) => {
  await pool.query('INSERT IGNORE INTO notification_reads (user_id, notification_id) VALUES (?, ?)', [req.user.id, req.params.id]);
  res.json({ ok: true });
});

export const markAllRead = asyncHandler(async (req, res) => {
  await pool.query(
    `INSERT IGNORE INTO notification_reads (user_id, notification_id)
     SELECT ?, n.id FROM notifications n WHERE ${VISIBLE}`,
    [req.user.id, req.user.id, req.user.role]
  );
  res.json({ ok: true });
});

export const sendNotification = asyncHandler(async (req, res) => {
  const { title, message, type = 'info', target_role = null } = req.body;
  if (!title?.trim() || !message?.trim()) throw httpError(400, 'Add a title and a message');
  if (!TYPES.includes(type)) throw httpError(400, 'Invalid notice type');
  if (target_role && !ROLES.includes(target_role)) throw httpError(400, 'Invalid audience');
  await broadcast({ title: title.trim(), message: message.trim(), type, targetRole: target_role || null, createdBy: req.user.id });
  res.status(201).json({ message: 'Notice sent' });
});

export const deleteNotification = asyncHandler(async (req, res) => {
  const [r] = await pool.query('DELETE FROM notifications WHERE id = ?', [req.params.id]);
  if (!r.affectedRows) throw httpError(404, 'Notice not found');
  res.json({ message: 'Notice removed' });
});
