import mysql from 'mysql2/promise';

// Cloud MySQL hosts (TiDB Cloud, Aiven, PlanetScale...) require TLS. Set DB_SSL=true in production.
export const dbSsl = process.env.DB_SSL === 'true' ? { minVersion: 'TLSv1.2', rejectUnauthorized: true } : undefined;

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'smart_university_transport',
  waitForConnections: true,
  connectionLimit: 10,
  dateStrings: true,
  decimalNumbers: true,
  ssl: dbSsl,
});

export default pool;
