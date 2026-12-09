import bcrypt from 'bcryptjs';
import pool from '../src/config/db.js';

export async function ensureDemoUsers() {
  const passwordHash = await bcrypt.hash('Password@123', 10);
  const users = [
    ['Transport Admin', 'admin@diu.edu.bd', 'admin', 'ADM-001', '01700000001', 'Transport Office'],
    ['University Authority', 'authority@diu.edu.bd', 'authority', 'AUT-001', '01700000002', 'Registrar Office'],
    ['Rahim Uddin', 'driver1@diu.edu.bd', 'driver', 'DRV-101', '01711000001', 'Transport Office'],
    ['Karim Mia', 'driver2@diu.edu.bd', 'driver', 'DRV-102', '01711000002', 'Transport Office'],
    ['Jalal Hossain', 'driver3@diu.edu.bd', 'driver', 'DRV-103', '01711000003', 'Transport Office'],
    ['Mehedi Hasen Zim', 'student@diu.edu.bd', 'student', '241-35-531', '01303607709', 'Software Engineering'],
    ['Dr. Nusrat Jahan', 'teacher@diu.edu.bd', 'teacher', 'TCH-210', '01722000001', 'Software Engineering'],
  ];

  for (const [name, email, role, universityId, phone, department] of users) {
    await pool.query(
      `INSERT INTO users (name, email, password_hash, role, university_id, phone, department, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'active')
       ON DUPLICATE KEY UPDATE
         password_hash = VALUES(password_hash),
         role = VALUES(role),
         status = 'active'`,
      [name, email, passwordHash, role, universityId, phone, department]
    );
  }
}
