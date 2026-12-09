export const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const fmtTime = (t) => {
  if (!t) return '—';
  const [h, m] = t.split(':');
  const H = Number(h);
  return `${((H + 11) % 12) + 1}:${m} ${H >= 12 ? 'PM' : 'AM'}`;
};
export const fmtDate = (d) =>
  d ? new Date(`${String(d).slice(0, 10)}T12:00:00`).toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' }) : '—';
export const fmtDay = (d) => new Date(`${String(d).slice(0, 10)}T12:00:00`).toLocaleDateString('en-GB', { weekday: 'short' });
export const toISO = (d = new Date()) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
export const addDays = (iso, n) => {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() + n);
  return toISO(d);
};
export const errMsg = (e) => e?.response?.data?.message || (e?.code === 'ERR_NETWORK' ? 'Cannot reach the server. Check that the backend is running' : e?.message) || 'Something went wrong';
export const timeAgo = (iso) => {
  if (!iso) return '';
  const s = Math.max(0, (Date.now() - new Date(iso.replace(' ', 'T')).getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return `${Math.floor(s / 86400)} d ago`;
};
export const dirLabel = (d) => (d === 'from_campus' ? 'From campus' : 'To campus');
// Stops are saved in "to campus" order; trips leaving campus run them in reverse.
export const orderedStops = (stops = [], direction) => (direction === 'from_campus' ? [...stops].reverse() : stops);
export const roleLabel = { student: 'Student', teacher: 'Teacher', driver: 'Driver', admin: 'Transport admin', authority: 'University authority' };
