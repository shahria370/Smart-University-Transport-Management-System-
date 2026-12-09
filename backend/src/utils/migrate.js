import pool from '../config/db.js';

const requiredColumns = {
  buses: {
    bus_number: "VARCHAR(30) NULL",
    name: "VARCHAR(100) NOT NULL DEFAULT 'University Bus'",
    capacity: "INT NOT NULL DEFAULT 40",
    status: "ENUM('active','maintenance','inactive') NOT NULL DEFAULT 'active'",
    current_status: "ENUM('idle','on_trip','delayed','breakdown') NOT NULL DEFAULT 'idle'",
    driver_id: 'INT NULL',
    lat: 'DECIMAL(10,7) NULL',
    lng: 'DECIMAL(10,7) NULL',
    speed: 'DECIMAL(5,1) NOT NULL DEFAULT 0',
    last_location_at: 'DATETIME NULL',
  },
};

async function hasColumn(table, column) {
  const [[row]] = await pool.query(`SELECT COUNT(*) AS c FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = ? AND column_name = ?`, [table, column]);
  return Number(row.c) > 0;
}

export async function migrateCompatibility() {
  const [[busTable]] = await pool.query(`SELECT COUNT(*) AS c FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'buses'`);
  if (!Number(busTable.c)) return;

  // Older versions used registration_no. Preserve it when present and create the new bus_number field.
  if (!(await hasColumn('buses', 'bus_number'))) {
    await pool.query(`ALTER TABLE buses ADD COLUMN bus_number VARCHAR(30) NULL AFTER id`);
    if (await hasColumn('buses', 'registration_no')) {
      await pool.query(`UPDATE buses SET bus_number = registration_no WHERE bus_number IS NULL`);
    }
  }

  for (const [column, definition] of Object.entries(requiredColumns.buses)) {
    if (!(await hasColumn('buses', column))) {
      await pool.query(`ALTER TABLE buses ADD COLUMN ${column} ${definition}`);
    }
  }

  // Existing rows from old schemas may have no bus number. Generate stable display numbers.
  const [rows] = await pool.query(`SELECT id FROM buses WHERE bus_number IS NULL OR TRIM(bus_number) = '' ORDER BY id`);
  for (const row of rows) {
    await pool.query('UPDATE buses SET bus_number=? WHERE id=?', [`Bus ${row.id}`, row.id]);
  }
}
