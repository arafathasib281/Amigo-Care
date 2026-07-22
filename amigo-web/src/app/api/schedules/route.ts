import { NextRequest, NextResponse } from "next/server";
import { db, insertId } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const patientId = req.nextUrl.searchParams.get("patientId");

  if (session.role === "PATIENT") {
    const rows = db
      .prepare(
        `SELECT s.*, m.name as medicine_name, m.dosage
         FROM schedules s JOIN medicines m ON s.medicine_id = m.id
         WHERE s.patient_id = ? AND s.active = 1 ORDER BY s.time_of_day ASC`
      )
      .all(Number(session.sub));
    return NextResponse.json({ schedules: rows });
  }

  if (patientId) {
    const rows = db
      .prepare(
        `SELECT s.*, m.name as medicine_name, m.dosage
         FROM schedules s JOIN medicines m ON s.medicine_id = m.id
         WHERE s.patient_id = ? ORDER BY s.active DESC, s.time_of_day ASC`
      )
      .all(Number(patientId));
    return NextResponse.json({ schedules: rows });
  }

  const rows = db
    .prepare(
      `SELECT s.*, m.name as medicine_name, m.dosage, p.name as patient_name, p.patient_code
       FROM schedules s JOIN medicines m ON s.medicine_id = m.id JOIN patients p ON s.patient_id = p.id
       WHERE s.active = 1 ORDER BY s.time_of_day ASC`
    )
    .all();
  return NextResponse.json({ schedules: rows });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "STAFF") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await req.json().catch(() => null);
  const patientId = Number(body?.patientId);
  const medicineId = Number(body?.medicineId);
  const timeOfDay = body?.timeOfDay?.toString();
  const frequency = body?.frequency?.toString() || "Daily";

  if (!patientId || !medicineId || !timeOfDay) {
    return NextResponse.json(
      { error: "Patient, medicine, and time of day are required." },
      { status: 400 }
    );
  }

  const result = db
    .prepare(
      `INSERT INTO schedules (patient_id, medicine_id, time_of_day, frequency) VALUES (?, ?, ?, ?)`
    )
    .run(patientId, medicineId, timeOfDay, frequency);

  return NextResponse.json({ schedule: { id: insertId(result) } });
}
