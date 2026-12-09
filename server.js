import 'dotenv/config';
import express from 'express';
import mysql from 'mysql2/promise';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import routes from './src/routes/root.js';
import pool, { dbSsl } from './src/config/db.js';
import { notFound, errorHandler } from './src/middleware/errorHandler.js';
import { ensureDemoUsers } from './scripts/ensureDemoUsers.js';
import { migrateCompatibility } from './src/utils/migrate.js';
import { ensureTransportData } from './scripts/ensureTransportData.js';

const app = express();
// Render/Railway/etc. sit behind a proxy; needed for correct client IPs in rate limiting.
app.set('trust proxy', 1);

// A development-safe fallback keeps demo login working even when the user
// has not created a .env file yet. Production deployments should always set JWT_SECRET.
if (!process.env.JWT_SECRET) console.warn('JWT_SECRET not set; using the local development fallback.');
const origin = process.env.CLIENT_URL === '*' || !process.env.CLIENT_URL ? true : process.env.CLIENT_URL.split(',');

app.use(helmet());
app.use(cors({ origin, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(morgan('dev'));
app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, max: 200, standardHeaders: true, legacyHeaders: false }));

app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', database: 'connected' });
  } catch {
    res.status(500).json({ status: 'error', database: 'unreachable' });
  }
});

app.use('/api', routes);
app.use(notFound);
app.use(errorHandler);

const port = process.env.PORT || 5000;

const start = async () => {
  try {
    const dbName = process.env.DB_NAME || 'smart_university_transport';
    const bootstrap = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      ssl: dbSsl,
    });
    await bootstrap.query(`CREATE DATABASE IF NOT EXISTS \`${dbName.replaceAll('`','')}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    await bootstrap.end();

    const [[table]] = await pool.query(
      `SELECT COUNT(*) AS count FROM information_schema.tables WHERE table_schema = ? AND table_name = 'users'`,
      [dbName]
    );
    if (Number(table.count) === 0) {
      console.log('Database tables not found. Running first-time database setup…');
      await import('./scripts/setup.js');
    }
    await migrateCompatibility();
    await ensureDemoUsers();
    await ensureTransportData();
    console.log('Database ready. Demo accounts verified: Password@123');
  } catch (error) {
    console.error('DATABASE BOOT ERROR:', error.message);
    console.error('If this is a new installation run: npm run db:setup');
    process.exitCode = 1;
    return;
  }

  app.listen(port, '0.0.0.0', () => console.log(`SUTMS API running on http://localhost:${port}`));
};

start();
