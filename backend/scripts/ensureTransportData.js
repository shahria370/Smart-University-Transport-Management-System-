import pool from '../src/config/db.js';

const campus = [23.8770, 90.3200];

const routeSeed = [
  {
    name: 'Dhanmondi – DIU Campus', start: 'Dhanmondi 27', end: 'DIU Campus', km: 28.5,
    desc: 'Via Asad Gate, Technical, Gabtoli and Aminbazar',
    stops: [
      ['Dhanmondi 27', 23.7561, 90.3732, 0], ['Asad Gate', 23.7625, 90.3718, 8],
      ['Technical', 23.7830, 90.3540, 20], ['Gabtoli', 23.7794, 90.3436, 28],
      ['Aminbazar', 23.7899, 90.3277, 38], ['DIU Campus', 23.8770, 90.3200, 70],
    ],
  },
  {
    name: 'Uttara – DIU Campus', start: 'Uttara Jashimuddin', end: 'DIU Campus', km: 24.0,
    desc: 'Via House Building, Abdullahpur and Birulia',
    stops: [
      ['Uttara Jashimuddin', 23.8645, 90.4001, 0], ['Uttara House Building', 23.8759, 90.3900, 8],
      ['Abdullahpur', 23.8800, 90.3800, 15], ['Birulia', 23.8820, 90.3500, 35],
      ['DIU Campus', 23.8770, 90.3200, 55],
    ],
  },
  {
    name: 'Mirpur – DIU Campus', start: 'Mirpur 10', end: 'DIU Campus', km: 26.0,
    desc: 'Via Mirpur 1, Gabtoli and Aminbazar',
    stops: [
      ['Mirpur 10', 23.8069, 90.3685, 0], ['Mirpur 1', 23.7956, 90.3537, 10],
      ['Gabtoli', 23.7794, 90.3436, 22], ['Aminbazar', 23.7899, 90.3277, 32],
      ['DIU Campus', 23.8770, 90.3200, 60],
    ],
  },
  {
    name: 'Mohammadpur – DIU Campus', start: 'Mohammadpur', end: 'DIU Campus', km: 22.0,
    desc: 'Via Shyamoli, Technical and Gabtoli',
    stops: [
      ['Mohammadpur', 23.7585, 90.3620, 0], ['Shyamoli', 23.7730, 90.3655, 8],
      ['Technical', 23.7830, 90.3540, 18], ['Gabtoli', 23.7794, 90.3436, 28],
      ['DIU Campus', 23.8770, 90.3200, 62],
    ],
  },
];

const busSeed = [
  ['Bus 1', 'DIU-TR-01', 'Padma', 40, 'active', 'driver1@diu.edu.bd', 23.8770, 90.3200],
  ['Bus 2', 'DIU-TR-02', 'Meghna', 40, 'active', 'driver1@diu.edu.bd', 23.7900, 90.3436],
  ['Bus 3', 'DIU-TR-03', 'Jamuna', 36, 'active', 'driver1@diu.edu.bd', 23.8069, 90.3685],
  ['Bus 4', 'DIU-TR-04', 'Surma', 40, 'active', 'driver2@diu.edu.bd', 23.8645, 90.4001],
  ['Bus 5', 'DIU-TR-05', 'Karnaphuli', 40, 'active', 'driver2@diu.edu.bd', 23.8800, 90.3800],
  ['Bus 6', 'DIU-TR-06', 'Teesta', 36, 'active', 'driver2@diu.edu.bd', 23.7956, 90.3537],
  ['Bus 7', 'DIU-TR-07', 'Buriganga', 40, 'active', 'driver3@diu.edu.bd', 23.7625, 90.3718],
  ['Bus 8', 'DIU-TR-08', 'Shitalakkhya', 32, 'active', 'driver3@diu.edu.bd', 23.7830, 90.3540],
  ['Bus 9', 'DIU-TR-09', 'Dhaleshwari', 40, 'active', null, 23.7899, 90.3277],
  ['Bus 10', 'DIU-TR-10', 'Brahmaputra', 40, 'maintenance', null, 23.8740, 90.3170],
];

export async function ensureTransportData() {
  for (const r of routeSeed) {
    const [[existingRoute]] = await pool.query('SELECT id FROM routes WHERE name=? LIMIT 1', [r.name]);
    const routeId = existingRoute?.id;
    if (!routeId) {
      const [ins] = await pool.query(
        'INSERT INTO routes (name,start_point,end_point,distance_km,description) VALUES (?,?,?,?,?)',
        [r.name, r.start, r.end, r.km, r.desc]
      );
      await pool.query(
        'INSERT INTO route_stops (route_id,stop_name,stop_order,lat,lng,arrival_offset_min) VALUES ?',
        [r.stops.map((s, i) => [ins.insertId, s[0], i + 1, s[1], s[2], s[3]])]
      );
    } else {
      const [[stopCount]] = await pool.query('SELECT COUNT(*) AS c FROM route_stops WHERE route_id=?', [routeId]);
      if (Number(stopCount.c) === 0) {
        await pool.query(
          'INSERT INTO route_stops (route_id,stop_name,stop_order,lat,lng,arrival_offset_min) VALUES ?',
          [r.stops.map((s, i) => [routeId, s[0], i + 1, s[1], s[2], s[3]])]
        );
      }
    }
  }

  const busRows = [];
  for (const b of busSeed) {
    const [[driver]] = b[5] ? await pool.query('SELECT id FROM users WHERE email=? LIMIT 1', [b[5]]) : [[null]];
    const driverId = driver?.id ?? null;
    const [[existing]] = await pool.query('SELECT id FROM buses WHERE bus_number=? LIMIT 1', [b[0]]);
    if (!existing) {
      const [ins] = await pool.query(
        `INSERT INTO buses (bus_number,name,capacity,status,current_status,driver_id,lat,lng,speed,last_location_at)
         VALUES (?,?,?,?,?,?,?,?,0,NOW())`,
        [b[0], b[2], b[3], b[4], 'idle', driverId, b[6], b[7]]
      );
      busRows.push({ ...b, id: ins.insertId });
    } else {
      // Keep existing operational status/location, but repair missing demo coordinates/driver links.
      await pool.query(
        `UPDATE buses SET
          name=COALESCE(NULLIF(name,''), ?),
          capacity=COALESCE(capacity, ?),
          lat=COALESCE(lat, ?),
          lng=COALESCE(lng, ?),
          last_location_at=COALESCE(last_location_at,NOW()),
          driver_id=COALESCE(driver_id, ?)
         WHERE id=?`,
        [b[2], b[3], b[6], b[7], driverId, existing.id]
      );
      busRows.push({ ...b, id: existing.id });
    }
  }

  const [[scheduleCount]] = await pool.query('SELECT COUNT(*) AS c FROM schedules');
  if (Number(scheduleCount.c) === 0) {
    const routeIds = {};
    const [routes] = await pool.query('SELECT id,name FROM routes');
    routes.forEach(r => { routeIds[r.name] = r.id; });
    const buses = await pool.query('SELECT id,bus_number FROM buses ORDER BY id');
    const busByNumber = {};
    buses[0].forEach(b => { busByNumber[b.bus_number] = b.id; });
    const days = 'Sun,Mon,Tue,Wed,Thu';
    const specs = [
      ['Bus 1','Dhanmondi – DIU Campus','to_campus','07:00:00','08:10:00'], ['Bus 1','Dhanmondi – DIU Campus','from_campus','16:00:00','17:10:00'],
      ['Bus 2','Dhanmondi – DIU Campus','to_campus','07:20:00','08:30:00'], ['Bus 2','Dhanmondi – DIU Campus','from_campus','16:20:00','17:30:00'],
      ['Bus 3','Mirpur – DIU Campus','to_campus','07:30:00','08:30:00'], ['Bus 3','Mirpur – DIU Campus','from_campus','16:30:00','17:30:00'],
      ['Bus 4','Uttara – DIU Campus','to_campus','07:10:00','08:05:00'], ['Bus 4','Uttara – DIU Campus','from_campus','16:10:00','17:05:00'],
      ['Bus 5','Uttara – DIU Campus','to_campus','07:35:00','08:30:00'], ['Bus 5','Uttara – DIU Campus','from_campus','16:35:00','17:30:00'],
      ['Bus 6','Mirpur – DIU Campus','to_campus','08:00:00','09:00:00'], ['Bus 6','Mirpur – DIU Campus','from_campus','17:00:00','18:00:00'],
      ['Bus 7','Mohammadpur – DIU Campus','to_campus','07:25:00','08:25:00'], ['Bus 7','Mohammadpur – DIU Campus','from_campus','16:25:00','17:25:00'],
      ['Bus 8','Mohammadpur – DIU Campus','to_campus','08:10:00','09:10:00'], ['Bus 8','Mohammadpur – DIU Campus','from_campus','17:10:00','18:10:00'],
      ['Bus 9','Dhanmondi – DIU Campus','to_campus','08:40:00','09:50:00'], ['Bus 9','Dhanmondi – DIU Campus','from_campus','17:40:00','18:50:00'],
    ];
    await pool.query(
      'INSERT INTO schedules (bus_id,route_id,direction,departure_time,arrival_time,days_of_week,status) VALUES ?',
      [specs.map(s => [busByNumber[s[0]], routeIds[s[1]], s[2], s[3], s[4], days, 'scheduled'])]
    );
  }

  console.log(`Transport data ready: ${busSeed.length} buses, ${routeSeed.length} routes.`);
}
