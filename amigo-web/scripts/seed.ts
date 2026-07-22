import bcrypt from "bcryptjs";
import path from "path";
import fs from "fs";
import { DatabaseSync } from "node:sqlite";

// Standalone seed: opens the same DB file the app uses, run before `next dev`.
const dataDir = path.join(process.cwd(), "data");
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
const db = new DatabaseSync(path.join(dataDir, "amigo.db"));
db.exec("PRAGMA foreign_keys = ON");

const insertId = (result: { lastInsertRowid: number | bigint }): number =>
  Number(result.lastInsertRowid);

db.exec(`
CREATE TABLE IF NOT EXISTS staff_users (
  id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'STAFF', created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS beds (
  id INTEGER PRIMARY KEY AUTOINCREMENT, bed_label TEXT NOT NULL, ward TEXT NOT NULL,
  rfid_tag_uid TEXT UNIQUE, created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS patients (
  id INTEGER PRIMARY KEY AUTOINCREMENT, patient_code TEXT NOT NULL UNIQUE, name TEXT NOT NULL,
  age INTEGER, gender TEXT, phone TEXT, condition_notes TEXT, password_hash TEXT NOT NULL,
  bed_id INTEGER REFERENCES beds(id) ON DELETE SET NULL, admitted_at TEXT NOT NULL DEFAULT (datetime('now')),
  active INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS medicines (
  id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, dosage TEXT, notes TEXT
);
CREATE TABLE IF NOT EXISTS schedules (
  id INTEGER PRIMARY KEY AUTOINCREMENT, patient_id INTEGER NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  medicine_id INTEGER NOT NULL REFERENCES medicines(id) ON DELETE CASCADE, time_of_day TEXT NOT NULL,
  frequency TEXT NOT NULL DEFAULT 'Daily', start_date TEXT NOT NULL DEFAULT (date('now')), end_date TEXT,
  active INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS deliveries (
  id INTEGER PRIMARY KEY AUTOINCREMENT, patient_id INTEGER NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  bed_id INTEGER REFERENCES beds(id) ON DELETE SET NULL, schedule_id INTEGER REFERENCES schedules(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'PENDING', requested_by TEXT, requested_at TEXT NOT NULL DEFAULT (datetime('now')),
  dispatched_at TEXT, arrived_at TEXT, delivered_at TEXT
);
CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT, audience TEXT NOT NULL DEFAULT 'STAFF', type TEXT NOT NULL,
  message TEXT NOT NULL, patient_id INTEGER REFERENCES patients(id) ON DELETE CASCADE,
  delivery_id INTEGER REFERENCES deliveries(id) ON DELETE CASCADE, is_read INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS robot_status (
  id INTEGER PRIMARY KEY CHECK (id = 1), status TEXT NOT NULL DEFAULT 'IDLE', battery INTEGER NOT NULL DEFAULT 100,
  current_location TEXT NOT NULL DEFAULT 'Charging Dock', active_delivery_id INTEGER REFERENCES deliveries(id) ON DELETE SET NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
`);

function reset() {
  db.exec(`
    DELETE FROM notifications; DELETE FROM deliveries; DELETE FROM schedules;
    DELETE FROM medicines; DELETE FROM patients; DELETE FROM beds; DELETE FROM staff_users;
    UPDATE robot_status SET status='IDLE', battery=96, current_location='Charging Dock', active_delivery_id=NULL WHERE id=1;
  `);
}
reset();

const hash = (pw: string) => bcrypt.hashSync(pw, 10);

const insertStaff = db.prepare(
  "INSERT INTO staff_users (name, email, password_hash, role) VALUES (?, ?, ?, ?)"
);
insertStaff.run("Nurse Aliya Rahman", "staff@amigo.care", hash("amigo123"), "STAFF");
insertStaff.run("Admin Farhan Kabir", "admin@amigo.care", hash("amigo123"), "STAFF");

const insertBed = db.prepare(
  "INSERT INTO beds (bed_label, ward, rfid_tag_uid) VALUES (?, ?, ?)"
);
const beds = [
  ["Bed 04", "General Ward A", "RFID-A12F88"],
  ["Bed 07", "General Ward A", "RFID-B77C21"],
  ["Bed 12", "Elderly Care Wing", "RFID-C40E09"],
  ["Bed 15", "Elderly Care Wing", "RFID-D915AA"],
  ["Bed 21", "ICU Recovery", "RFID-E3B471"],
];
const bedIds = beds.map((b) => insertId(insertBed.run(...b)));

const insertMed = db.prepare("INSERT INTO medicines (name, dosage, notes) VALUES (?, ?, ?)");
const medIds = {
  paracetamol: insertId(insertMed.run("Paracetamol", "500mg", "Take after meals")),
  metformin: insertId(insertMed.run("Metformin", "850mg", "For blood sugar control")),
  amlodipine: insertId(insertMed.run("Amlodipine", "5mg", "Blood pressure, once daily")),
  vitaminD: insertId(insertMed.run("Vitamin D3", "1000 IU", "With breakfast")),
};

const insertPatient = db.prepare(
  `INSERT INTO patients (patient_code, name, age, gender, phone, condition_notes, password_hash, bed_id)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
);
const patients = [
  ["P-1001", "Abdul Karim", 72, "Male", "017xxxxxxx1", "Post-surgery recovery, hypertension", bedIds[0]],
  ["P-1002", "Rehana Begum", 68, "Female", "017xxxxxxx2", "Type 2 diabetes, mobility limited", bedIds[1]],
  ["P-1003", "Yusuf Ali", 80, "Male", "017xxxxxxx3", "Elderly care, arthritis", bedIds[2]],
  ["P-1004", "Sultana Kabir", 75, "Female", "017xxxxxxx4", "Hypertension, mild dementia", bedIds[3]],
];
const patientIds = patients.map((p) =>
  insertId(insertPatient.run(p[0], p[1], p[2], p[3], p[4], p[5], hash("patient123"), p[6]))
);

const insertSchedule = db.prepare(
  `INSERT INTO schedules (patient_id, medicine_id, time_of_day, frequency) VALUES (?, ?, ?, ?)`
);
insertSchedule.run(patientIds[0], medIds.paracetamol, "08:00", "Daily");
insertSchedule.run(patientIds[0], medIds.amlodipine, "20:00", "Daily");
insertSchedule.run(patientIds[1], medIds.metformin, "13:00", "Twice daily");
insertSchedule.run(patientIds[2], medIds.vitaminD, "09:00", "Daily");
insertSchedule.run(patientIds[3], medIds.amlodipine, "08:30", "Daily");

const insertDelivery = db.prepare(
  `INSERT INTO deliveries (patient_id, bed_id, schedule_id, status, requested_by, dispatched_at, arrived_at, delivered_at)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
);
insertDelivery.run(
  patientIds[1],
  bedIds[1],
  null,
  "DELIVERED",
  "Nurse Aliya Rahman",
  new Date(Date.now() - 3600_000).toISOString(),
  new Date(Date.now() - 3300_000).toISOString(),
  new Date(Date.now() - 3200_000).toISOString()
);
insertDelivery.run(
  patientIds[3],
  bedIds[3],
  null,
  "DELIVERED",
  "Admin Farhan Kabir",
  new Date(Date.now() - 7200_000).toISOString(),
  new Date(Date.now() - 6900_000).toISOString(),
  new Date(Date.now() - 6800_000).toISOString()
);

const insertNotif = db.prepare(
  `INSERT INTO notifications (audience, type, message, patient_id, delivery_id, is_read) VALUES (?, ?, ?, ?, ?, ?)`
);
insertNotif.run(
  "STAFF",
  "DELIVERED",
  "Amigo confirmed delivery of Metformin to Rehana Begum, Bed 07.",
  patientIds[1],
  null,
  1
);
insertNotif.run(
  "PATIENT",
  "DELIVERED",
  "Your Amlodipine has been delivered by Amigo. Please take it as prescribed.",
  patientIds[3],
  null,
  0
);

console.log("Seed complete.");
console.log("Staff login: staff@amigo.care / amigo123");
console.log("Patient login: P-1001 / patient123 (Abdul Karim)");
