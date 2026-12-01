CREATE DATABASE IF NOT EXISTS lapanganku
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE lapanganku;

CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(30) PRIMARY KEY,
  username VARCHAR(100) NOT NULL UNIQUE,
  nama VARCHAR(150) NOT NULL,
  email VARCHAR(150) UNIQUE,
  wa VARCHAR(30),
  password_hash CHAR(64) NOT NULL,
  role ENUM('penyewa', 'petugas', 'admin') NOT NULL DEFAULT 'penyewa',
  aktif BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sport_types (
  id VARCHAR(50) PRIMARY KEY,
  nama VARCHAR(100) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS courts (
  id VARCHAR(30) PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  sport VARCHAR(50) NOT NULL,
  spec TEXT,
  open_hour TINYINT UNSIGNED NOT NULL DEFAULT 7,
  close_hour TINYINT UNSIGNED NOT NULL DEFAULT 22,
  lamp_start_hour TINYINT UNSIGNED NOT NULL DEFAULT 17,
  status ENUM('aktif', 'nonaktif') NOT NULL DEFAULT 'aktif',
  weekday_day_price DECIMAL(12,2) NOT NULL DEFAULT 0,
  weekday_night_price DECIMAL(12,2) NOT NULL DEFAULT 0,
  weekend_day_price DECIMAL(12,2) NOT NULL DEFAULT 0,
  weekend_night_price DECIMAL(12,2) NOT NULL DEFAULT 0,
  img LONGTEXT,
  booked_json LONGTEXT,
  maintenance_json LONGTEXT,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS bookings (
  id VARCHAR(30) PRIMARY KEY,
  user_id VARCHAR(30),
  court VARCHAR(150) NOT NULL,
  court_id VARCHAR(30),
  nama VARCHAR(150) NOT NULL,
  wa VARCHAR(30),
  email VARCHAR(150),
  date_booking DATE NOT NULL,
  start_hour TINYINT UNSIGNED NOT NULL DEFAULT 7,
  end_hour TINYINT UNSIGNED NOT NULL DEFAULT 8,
  duration_hours TINYINT UNSIGNED NOT NULL DEFAULT 1,
  time_booking VARCHAR(100),
  total DECIMAL(12,2) NOT NULL DEFAULT 0,
  status ENUM('menunggu_pembayaran', 'lunas', 'selesai', 'batal') NOT NULL DEFAULT 'menunggu_pembayaran',
  payment_method VARCHAR(50) NOT NULL DEFAULT 'tunai',
  via TEXT,
  catatan TEXT,
  created_by VARCHAR(150),
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (court_id) REFERENCES courts(id) ON DELETE SET NULL,
  INDEX idx_bookings_status (status),
  INDEX idx_bookings_court_date (court_id, date_booking),
  INDEX idx_bookings_user (user_id),
  INDEX idx_bookings_created (created_at)
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  actor VARCHAR(150) NOT NULL,
  actor_role VARCHAR(30),
  action_type ENUM('login', 'booking', 'bayar', 'batal', 'ekspor', 'lainnya') NOT NULL DEFAULT 'lainnya',
  action TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_audit_type (action_type),
  INDEX idx_audit_created (created_at)
);
