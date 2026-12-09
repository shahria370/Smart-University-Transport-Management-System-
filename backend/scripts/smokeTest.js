// Run while the backend is running: npm run smoke
const base = process.env.API_URL || 'http://localhost:5000/api';
const demos = [
  ['student', 'student@diu.edu.bd'],
  ['teacher', 'teacher@diu.edu.bd'],
  ['driver', 'driver1@diu.edu.bd'],
  ['admin', 'admin@diu.edu.bd'],
  ['authority', 'authority@diu.edu.bd'],
];

async function request(path, options = {}) {
  const res = await fetch(`${base}${path}`, { headers: { 'Content-Type': 'application/json', ...(options.headers || {}) }, ...options });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${path} -> ${res.status}: ${body.message || 'request failed'}`);
  return body;
}

try {
  const health = await request('/health');
  console.log('✓ health:', health.status, health.database);
  for (const [role, email] of demos) {
    const data = await request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password: 'Password@123' }) });
    if (data.user?.role !== role) throw new Error(`${email} returned role ${data.user?.role}, expected ${role}`);
    const dash = await request('/dashboard', { headers: { Authorization: `Bearer ${data.token}` } });
    console.log(`✓ ${role} login + dashboard`);
    if (!dash.role) throw new Error(`${role} dashboard did not return a role`);
  }
  console.log('All demo login/API smoke tests passed.');
} catch (error) {
  console.error('SMOKE TEST FAILED:', error.message);
  process.exit(1);
}
