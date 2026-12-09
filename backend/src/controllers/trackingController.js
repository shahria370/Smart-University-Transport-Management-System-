import pool from '../config/db.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const liveBuses = asyncHandler(async (_req, res) => {
  const [rows] = await pool.query(
    `SELECT b.id, b.bus_number, b.name, b.status, b.current_status, b.lat, b.lng, b.speed, b.last_location_at,
            TIMESTAMPDIFF(SECOND, b.last_location_at, NOW()) AS seconds_ago,
            u.name AS driver_name, u.phone AS driver_phone,
            t.id AS trip_id, t.status AS trip_status, t.delay_minutes, t.stops_reached, t.started_at,
            s.direction, s.route_id, s.departure_time, r.name AS route_name,
            (SELECT COUNT(*) FROM route_stops rs WHERE rs.route_id = s.route_id) AS stop_count
       FROM buses b
       LEFT JOIN users u ON u.id = b.driver_id
       LEFT JOIN trips t ON t.bus_id = b.id AND t.status IN ('started','in_progress')
       LEFT JOIN schedules s ON s.id = t.schedule_id
       LEFT JOIN routes r ON r.id = s.route_id
      WHERE b.status <> 'inactive' AND b.lat IS NOT NULL
      ORDER BY b.bus_number`
  );
  res.json({ buses: rows, serverTime: new Date().toISOString() });
});
