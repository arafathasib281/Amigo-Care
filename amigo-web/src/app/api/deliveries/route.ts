import { NextRequest, NextResponse } from "next/server";
import { db, insertId } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (session.role === "PATIENT") {
    const rows = db
      .prepare(
        `SELECT d.*, b.bed_label FROM deliveries d LEFT JOIN beds b ON d.bed_id = b.id
         WHERE d.patient_id = ? ORDER BY d.requested_at DESC LIMIT 50`
      )
      .all(Number(session.sub));
    return NextResponse.json({ deliveries: rows });
  }

  const rows = db
    .prepare(
      `SELECT d.*, p.name as patient_name, p.patient_code, b.bed_label, b.ward
       FROM deliveries d
       JOIN patients p ON d.patient_id = p.id
       LEFT JOIN beds b ON d.bed_id = b.id
       ORDER BY d.requested_at DESC LIMIT 100`
    )
    .all();
  return NextResponse.json({ deliveries: rows });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "STAFF") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const robot = db.prepare("SELECT * FROM robot_status WHERE id = 1").get() as any;
  if (robot && robot.status !== "IDLE") {
    return NextResponse.json(
      { error: "Amigo is already out on a delivery. Wait for it to return to the dock." },
      { status: 409 }
    );
  }

  const body = await req.json().catch(() => null);
  const patientId = Number(body?.patientId);
  const scheduleId = body?.scheduleId ? Number(body.scheduleId) : null;

  const patient = db.prepare("SELECT * FROM patients WHERE id = ?").get(patientId) as any;
  if (!patient) return NextResponse.json({ error: "Patient not found." }, { status: 404 });
  if (!patient.bed_id) {
    return NextResponse.json(
      { error: "This patient has no bed / RFID tag assigned yet." },
      { status: 400 }
    );
  }

  const now = new Date().toISOString();
  const result = db
    .prepare(
      `INSERT INTO deliveries (patient_id, bed_id, schedule_id, status, requested_by, dispatched_at)
       VALUES (?, ?, ?, 'DISPATCHED', ?, ?)`
    )
    .run(patientId, patient.bed_id, scheduleId, session.name, now);
  const deliveryId = insertId(result);

  db.prepare(
    `UPDATE robot_status SET status = 'DELIVERING', current_location = 'Following line — en route', active_delivery_id = ?, updated_at = ? WHERE id = 1`
  ).run(deliveryId, now);

  db.prepare(
    `INSERT INTO notifications (audience, type, message, patient_id, delivery_id) VALUES ('STAFF', 'DISPATCHED', ?, ?, ?)`
  ).run(
    `Amigo has left the dock carrying medicine for ${patient.name}. Following the line toward their bed.`,
    patientId,
    deliveryId
  );

  return NextResponse.json({ delivery: { id: deliveryId } });
}
