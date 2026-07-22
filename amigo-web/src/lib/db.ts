import { DatabaseSync } from "node:sqlite";
import path from "path";
import fs from "fs";

const dataDir = path.join(process.cwd(), "data");
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

const dbPath = path.join(dataDir, "amigo.db");

declare global {
  // eslint-disable-next-line no-var
  var __amigoDb: DatabaseSync | undefined;
}

export const db = global.__amigoDb ?? new DatabaseSync(dbPath);
if (process.env.NODE_ENV !== "production") global.__amigoDb = db;

db.exec("PRAGMA foreign_keys = ON");

db.exec(`
CREATE TABLE IF NOT EXISTS staff_users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'STAFF',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS beds (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  bed_label TEXT NOT NULL,
  ward TEXT NOT NULL,
  rfid_tag_uid TEXT UNIQUE,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS patients (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  patient_code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  age INTEGER,
  gender TEXT,
  phone TEXT,
  condition_notes TEXT,
  password_hash TEXT NOT NULL,
  bed_id INTEGER REFERENCES beds(id) ON DELETE SET NULL,
  admitted_at TEXT NOT NULL DEFAULT (datetime('now')),
  active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS medicines (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  dosage TEXT,
  notes TEXT
);

CREATE TABLE IF NOT EXISTS schedules (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  patient_id INTEGER NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  medicine_id INTEGER NOT NULL REFERENCES medicines(id) ON DELETE CASCADE,
  time_of_day TEXT NOT NULL,
  frequency TEXT NOT NULL DEFAULT 'Daily',
  start_date TEXT NOT NULL DEFAULT (date('now')),
  end_date TEXT,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS deliveries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  patient_id INTEGER NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  bed_id INTEGER REFERENCES beds(id) ON DELETE SET NULL,
  schedule_id INTEGER REFERENCES schedules(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'PENDING',
  requested_by TEXT,
  requested_at TEXT NOT NULL DEFAULT (datetime('now')),
  dispatched_at TEXT,
  arrived_at TEXT,
  delivered_at TEXT
);

CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  audience TEXT NOT NULL DEFAULT 'STAFF',
  type TEXT NOT NULL,
  message TEXT NOT NULL,
  patient_id INTEGER REFERENCES patients(id) ON DELETE CASCADE,
  delivery_id INTEGER REFERENCES deliveries(id) ON DELETE CASCADE,
  is_read INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS robot_status (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  status TEXT NOT NULL DEFAULT 'IDLE',
  battery INTEGER NOT NULL DEFAULT 100,
  current_location TEXT NOT NULL DEFAULT 'Charging Dock',
  active_delivery_id INTEGER REFERENCES deliveries(id) ON DELETE SET NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
`);

const robotRow = db.prepare("SELECT id FROM robot_status WHERE id = 1").get();
if (!robotRow) {
  db.prepare(
    "INSERT INTO robot_status (id, status, battery, current_location) VALUES (1, 'IDLE', 96, 'Charging Dock')"
  ).run();
}

/** node:sqlite returns lastInsertRowid as a BigInt — convert to a plain
 * number so it's safe to use as a bind param elsewhere and to JSON.stringify. */
export function insertId(result: { lastInsertRowid: number | bigint }): number {
  return Number(result.lastInsertRowid);
}

export default db;
