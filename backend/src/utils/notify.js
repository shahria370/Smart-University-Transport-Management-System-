import pool from '../config/db.js';

export async function notifyUsers(userIds, { title, message, type = 'info', createdBy = null }) {
  const ids = [...new Set(userIds)].filter(Boolean);
  if (!ids.length) return;
  const values = ids.map((id) => [id, title, message, type, createdBy]);
  await pool.query('INSERT INTO notifications (user_id, title, message, type, created_by) VALUES ?', [values]);
}

export async function broadcast({ title, message, type = 'info', targetRole = null, createdBy = null }) {
  await pool.query(
    'INSERT INTO notifications (user_id, target_role, title, message, type, created_by) VALUES (NULL, ?, ?, ?, ?, ?)',
    [targetRole, title, message, type, createdBy]
  );
}

export async function notifyScheduleRiders(scheduleId, date, payload) {
  const [rows] = await pool.query(
    "SELECT DISTINCT user_id FROM bookings WHERE schedule_id = ? AND travel_date = ? AND status = 'confirmed'",
    [scheduleId, date]
  );
  await notifyUsers(rows.map((r) => r.user_id), payload);
}
