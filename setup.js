// Fresh database setup + demo data for Smart University Transport Management System.
// Run: npm run db:setup
import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';
import { dbSsl } from '../src/config/db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbName = process.env.DB_NAME || 'smart_university_transport';
const conn = await mysql.createConnection({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  multipleStatements: true,
  ssl: dbSsl,
});

try {
  console.log(`Setting up MySQL database: ${dbName}`);
  const schema = fs.readFileSync(path.join(__dirname, '../database/schema.sql'), 'utf8').replaceAll('smart_university_transport', dbName);
  await conn.query(schema);
  await conn.query(`USE \`${dbName}\``);

  const hash = await bcrypt.hash('Password@123', 10);
  const users = [
    ['Transport Admin', 'admin@diu.edu.bd', 'admin', 'ADM-001', '01700000001', 'Transport Office'],
    ['University Authority', 'authority@diu.edu.bd', 'authority', 'AUT-001', '01700000002', 'Registrar Office'],
    ['Rahim Uddin', 'driver1@diu.edu.bd', 'driver', 'DRV-101', '01711000001', 'Transport Office'],
    ['Karim Mia', 'driver2@diu.edu.bd', 'driver', 'DRV-102', '01711000002', 'Transport Office'],
    ['Jalal Hossain', 'driver3@diu.edu.bd', 'driver', 'DRV-103', '01711000003', 'Transport Office'],
    ['Mehedi Hasen Zim', 'student@diu.edu.bd', 'student', '241-35-531', '01303607709', 'Software Engineering'],
    ['Dr. Nusrat Jahan', 'teacher@diu.edu.bd', 'teacher', 'TCH-210', '01722000001', 'Software Engineering'],
  ].map(u => [u[0], u[1], hash, u[2], u[3], u[4], u[5]]);
  await conn.query(`INSERT INTO users (name,email,password_hash,role,university_id,phone,department) VALUES ?`, [users]);

  const [[d1]] = await conn.query("SELECT id FROM users WHERE email='driver1@diu.edu.bd'");
  const [[d2]] = await conn.query("SELECT id FROM users WHERE email='driver2@diu.edu.bd'");
  const [[d3]] = await conn.query("SELECT id FROM users WHERE email='driver3@diu.edu.bd'");
  const [[teacher]] = await conn.query("SELECT id FROM users WHERE email='teacher@diu.edu.bd'");

  const campus = [23.877, 90.32];
  const buses = [
    ['Bus 1', 'DIU-TR-01', 'Padma', 40, 'active', d1.id, campus[0], campus[1]],
    ['Bus 2', 'DIU-TR-02', 'Meghna', 40, 'active', d1.id, 23.79, 90.3436],
    ['Bus 3', 'DIU-TR-03', 'Jamuna', 36, 'active', d1.id, 23.8069, 90.3685],
    ['Bus 4', 'DIU-TR-04', 'Surma', 40, 'active', d2.id, 23.8645, 90.4001],
    ['Bus 5', 'DIU-TR-05', 'Karnaphuli', 40, 'active', d2.id, 23.88, 90.38],
    ['Bus 6', 'DIU-TR-06', 'Teesta', 36, 'active', d2.id, 23.7956, 90.3537],
    ['Bus 7', 'DIU-TR-07', 'Buriganga', 40, 'active', d3.id, 23.7625, 90.3718],
    ['Bus 8', 'DIU-TR-08', 'Shitalakkhya', 32, 'active', d3.id, 23.783, 90.354],
    ['Bus 9', 'DIU-TR-09', 'Dhaleshwari', 40, 'active', null, 23.7899, 90.3277],
    ['Bus 10', 'DIU-TR-10', 'Brahmaputra', 40, 'maintenance', null, campus[0]-0.003, campus[1]-0.003],
  ];
  await conn.query(
    'INSERT INTO buses (bus_number, name, capacity, status, driver_id, lat, lng, last_location_at) VALUES ?',
    [buses.map(b => [b[0], b[2], b[3], b[4], b[5], b[6], b[7], new Date()])]
  );

  const routes = [
    ['Dhanmondi – DIU Campus', 'Dhanmondi 27', 'DIU Campus', 28.5, 'Via Asad Gate, Technical, Gabtoli and Aminbazar', [
      ['Dhanmondi 27', 23.7561, 90.3732, 0], ['Asad Gate', 23.7625, 90.3718, 8], ['Technical', 23.783, 90.354, 20], ['Gabtoli', 23.7794, 90.3436, 28], ['Aminbazar', 23.7899, 90.3277, 38], ['DIU Campus', 23.877, 90.32, 70]
    ]],
    ['Uttara – DIU Campus', 'Uttara Jashimuddin', 'DIU Campus', 24.0, 'Via House Building, Abdullahpur and Birulia', [
      ['Uttara Jashimuddin', 23.8645, 90.4001, 0], ['Uttara House Building', 23.8759, 90.39, 8], ['Abdullahpur', 23.88, 90.38, 15], ['Birulia', 23.882, 90.35, 35], ['DIU Campus', 23.877, 90.32, 55]
    ]],
    ['Mirpur – DIU Campus', 'Mirpur 10', 'DIU Campus', 26.0, 'Via Mirpur 1, Gabtoli and Aminbazar', [
      ['Mirpur 10', 23.8069, 90.3685, 0], ['Mirpur 1', 23.7956, 90.3537, 10], ['Gabtoli', 23.7794, 90.3436, 22], ['Aminbazar', 23.7899, 90.3277, 32], ['DIU Campus', 23.877, 90.32, 60]
    ]],
    ['Mohammadpur – DIU Campus', 'Mohammadpur', 'DIU Campus', 22.0, 'Via Shyamoli, Technical and Gabtoli', [
      ['Mohammadpur', 23.7585, 90.3620, 0], ['Shyamoli', 23.7730, 90.3655, 8], ['Technical', 23.783, 90.354, 18], ['Gabtoli', 23.7794, 90.3436, 28], ['DIU Campus', 23.877, 90.32, 62]
    ]],
  ];
  const routeIds = [];
  for (const [name, start, end, km, desc, stops] of routes) {
    const [r] = await conn.query('INSERT INTO routes (name,start_point,end_point,distance_km,description) VALUES (?,?,?,?,?)', [name,start,end,km,desc]);
    await conn.query('INSERT INTO route_stops (route_id,stop_name,stop_order,lat,lng,arrival_offset_min) VALUES ?', [stops.map((s,i)=>[r.insertId,s[0],i+1,s[1],s[2],s[3]])]);
    routeIds.push(r.insertId);
  }
  // Cloud databases (e.g. TiDB) may not hand out consecutive AUTO_INCREMENT ids, so map numbers to real ids.
  const [busRows] = await conn.query('SELECT id, bus_number FROM buses');
  const busIdByNo = Object.fromEntries(busRows.map(b => [Number(b.bus_number.replace('Bus ', '')), b.id]));

  const days = 'Sun,Mon,Tue,Wed,Thu';
  const schedules = [
    [1,1,'to_campus','07:00:00','08:10:00'], [1,1,'from_campus','16:00:00','17:10:00'],
    [2,1,'to_campus','07:20:00','08:30:00'], [2,1,'from_campus','16:20:00','17:30:00'],
    [3,3,'to_campus','07:30:00','08:30:00'], [3,3,'from_campus','16:30:00','17:30:00'],
    [4,2,'to_campus','07:10:00','08:05:00'], [4,2,'from_campus','16:10:00','17:05:00'],
    [5,2,'to_campus','07:35:00','08:30:00'], [5,2,'from_campus','16:35:00','17:30:00'],
    [6,3,'to_campus','08:00:00','09:00:00'], [6,3,'from_campus','17:00:00','18:00:00'],
    [7,4,'to_campus','07:25:00','08:25:00'], [7,4,'from_campus','16:25:00','17:25:00'],
    [8,4,'to_campus','08:10:00','09:10:00'], [8,4,'from_campus','17:10:00','18:10:00'],
    [9,1,'to_campus','08:40:00','09:50:00'], [9,1,'from_campus','17:40:00','18:50:00'],
  ];
  await conn.query('INSERT INTO schedules (bus_id,route_id,direction,departure_time,arrival_time,days_of_week) VALUES ?', [schedules.map(([bus, route, ...rest])=>[busIdByNo[bus], routeIds[route-1], ...rest, days])]);

  await conn.query(
    `INSERT INTO transport_requests (teacher_id,requested_date,preferred_time,destination,passengers,purpose,status,note) VALUES
     (?,DATE_ADD(CURDATE(),INTERVAL 2 DAY),'10:30:00','Main Auditorium',3,'Faculty meeting transport','pending','Please confirm pickup point'),
     (?,DATE_ADD(CURDATE(),INTERVAL 5 DAY),'15:00:00','DIU Permanent Campus',8,'Department workshop','approved','Approved by transport office')`,
    [teacher.id,teacher.id]
  );
  await conn.query(`INSERT INTO notifications (user_id,target_role,title,message,type) VALUES
    (NULL,NULL,'Welcome to Smart University Transport','Book a seat, track your bus live and get delay alerts here.','info'),
    (NULL,'student','Booking window','Seats can be booked up to 14 days ahead.','info'),
    (NULL,'teacher','Faculty transport','Submit transport requests for meetings, workshops and university events.','info')`);

  console.log('\nDatabase ready. Demo password for all accounts: Password@123');
  console.log('student@diu.edu.bd | teacher@diu.edu.bd | driver1@diu.edu.bd | admin@diu.edu.bd | authority@diu.edu.bd');
} finally {
  await conn.end();
}
