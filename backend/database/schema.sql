-- Smart University Transport Management System : MySQL schema
CREATE DATABASE IF NOT EXISTS smart_university_transport CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE smart_university_transport;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS notification_reads, notifications, transport_requests, bookings, trips, schedules, route_stops, routes, buses, users;
SET FOREIGN_KEY_CHECKS = 1;

CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('student','teacher','driver','admin','authority') NOT NULL DEFAULT 'student',
  university_id VARCHAR(50) NULL,
  phone VARCHAR(30) NULL,
  department VARCHAR(100) NULL,
  address VARCHAR(255) NULL,
  status ENUM('active','suspended') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_users_role (role)
);

CREATE TABLE buses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  bus_number VARCHAR(30) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL,
  capacity INT NOT NULL DEFAULT 40,
  status ENUM('active','maintenance','inactive') NOT NULL DEFAULT 'active',
  current_status ENUM('idle','on_trip','delayed','breakdown') NOT NULL DEFAULT 'idle',
  driver_id INT NULL,
  lat DECIMAL(10,7) NULL,
  lng DECIMAL(10,7) NULL,
  speed DECIMAL(5,1) NOT NULL DEFAULT 0,
  last_location_at DATETIME NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (driver_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE routes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  start_point VARCHAR(120) NOT NULL,
  end_point VARCHAR(120) NOT NULL,
  distance_km DECIMAL(6,1) NOT NULL DEFAULT 0,
  description TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Stops are stored in the "to campus" direction. "from campus" trips use the reverse order.
CREATE TABLE route_stops (
  id INT AUTO_INCREMENT PRIMARY KEY,
  route_id INT NOT NULL,
  stop_name VARCHAR(120) NOT NULL,
  stop_order INT NOT NULL,
  lat DECIMAL(10,7) NULL,
  lng DECIMAL(10,7) NULL,
  arrival_offset_min INT NOT NULL DEFAULT 0,
  FOREIGN KEY (route_id) REFERENCES routes(id) ON DELETE CASCADE,
  INDEX idx_stops_route (route_id, stop_order)
);

CREATE TABLE schedules (
  id INT AUTO_INCREMENT PRIMARY KEY,
  bus_id INT NOT NULL,
  route_id INT NOT NULL,
  direction ENUM('to_campus','from_campus') NOT NULL DEFAULT 'to_campus',
  departure_time TIME NOT NULL,
  arrival_time TIME NOT NULL,
  days_of_week VARCHAR(40) NOT NULL DEFAULT 'Sun,Mon,Tue,Wed,Thu',
  status ENUM('scheduled','delayed','cancelled') NOT NULL DEFAULT 'scheduled',
  note VARCHAR(255) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (bus_id) REFERENCES buses(id) ON DELETE CASCADE,
  FOREIGN KEY (route_id) REFERENCES routes(id) ON DELETE CASCADE
);

CREATE TABLE transport_requests (
  id INT AUTO_INCREMENT PRIMARY KEY,
  teacher_id INT NOT NULL,
  requested_date DATE NOT NULL,
  preferred_time TIME NOT NULL,
  destination VARCHAR(180) NOT NULL,
  passengers INT NOT NULL DEFAULT 1,
  purpose VARCHAR(255) NOT NULL,
  status ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  note VARCHAR(255) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (teacher_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_transport_requests_teacher (teacher_id, requested_date),
  INDEX idx_transport_requests_status (status, requested_date)
);

CREATE TABLE bookings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  schedule_id INT NOT NULL,
  travel_date DATE NOT NULL,
  seat_number INT NOT NULL,
  pickup_stop_id INT NULL,
  dropoff_stop_id INT NULL,
  status ENUM('confirmed','cancelled') NOT NULL DEFAULT 'confirmed',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (schedule_id) REFERENCES schedules(id) ON DELETE CASCADE,
  FOREIGN KEY (pickup_stop_id) REFERENCES route_stops(id) ON DELETE SET NULL,
  FOREIGN KEY (dropoff_stop_id) REFERENCES route_stops(id) ON DELETE SET NULL,
  INDEX idx_bookings_seat (schedule_id, travel_date, status),
  INDEX idx_bookings_user (user_id, travel_date)
);

CREATE TABLE trips (
  id INT AUTO_INCREMENT PRIMARY KEY,
  schedule_id INT NOT NULL,
  bus_id INT NOT NULL,
  driver_id INT NOT NULL,
  trip_date DATE NOT NULL,
  status ENUM('started','in_progress','completed','cancelled') NOT NULL DEFAULT 'started',
  delay_minutes INT NOT NULL DEFAULT 0,
  stops_reached INT NOT NULL DEFAULT 0,
  notes VARCHAR(255) NULL,
  started_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  ended_at DATETIME NULL,
  FOREIGN KEY (schedule_id) REFERENCES schedules(id) ON DELETE CASCADE,
  FOREIGN KEY (bus_id) REFERENCES buses(id) ON DELETE CASCADE,
  FOREIGN KEY (driver_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_trips_active (bus_id, status)
);

CREATE TABLE notifications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NULL,
  target_role ENUM('student','teacher','driver','admin','authority') NULL,
  title VARCHAR(150) NOT NULL,
  message TEXT NOT NULL,
  type ENUM('info','delay','cancellation','route_change','alert','booking') NOT NULL DEFAULT 'info',
  created_by INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_notif_user (user_id, created_at)
);

CREATE TABLE notification_reads (
  user_id INT NOT NULL,
  notification_id INT NOT NULL,
  read_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, notification_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (notification_id) REFERENCES notifications(id) ON DELETE CASCADE
);
