import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const id = Number(params.id);
  if (session.role === "PATIENT" && Number(session.sub) !== id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const patient = db
    .prepare(
      `SELECT p.*, b.bed_label, b.ward, b.rfid_tag_uid
       FROM patients p LEFT JOIN beds b ON p.bed_id = b.id
       WHERE p.id = ?`
    )
    .get(id) as any;

  if (!patient) return NextResponse.json({ error: "Patient not found." }, { status: 404 });

  const schedules = db
    .prepare(
      `SELECT s.*, m.name as medicine_name, m.dosage
       FROM schedules s JOIN medicines m ON s.medicine_id = m.id
       WHERE s.patient_id = ? ORDER BY s.active DESC, s.time_of_day ASC`
    )
    .all(id);

  const deliveries = db
    .prepare(
      `SELECT d.*, b.bed_label
       FROM deliveries d LEFT JOIN beds b ON d.bed_id = b.id
       WHERE d.patient_id = ? ORDER BY d.requested_at DESC LIMIT 25`
    )
    .all(id);

  delete patient.password_hash;

  return NextResponse.json({ patient, schedules, deliveries });
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session || session.role !== "STAFF") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const id = Number(params.id);
  const body = await req.json().catch(() => null);

  const fields: string[] = [];
  const values: any[] = [];

  for (const key of ["name", "age", "gender", "phone", "condition_notes"] as const) {
    const bodyKey = key === "condition_notes" ? "conditionNotes" : key;
    if (body?.[bodyKey] !== undefined) {
      fields.push(`${key} = ?`);
      values.push(body[bodyKey]);
    }
  }

  if (body?.bedId !== undefined) {
    const bedId = body.bedId ? Number(body.bedId) : null;
    if (bedId) {
      const occupied = db
        .prepare("SELECT id FROM patients WHERE bed_id = ? AND active = 1 AND id != ?")
        .get(bedId, id);
      if (occupied) {
        return NextResponse.json(
          { error: "That bed is already assigned to another patient." },
          { status: 409 }
        );
      }
    }
    fields.push("bed_id = ?");
    values.push(bedId);
  }

  if (body?.active !== undefined) {
    fields.push("active = ?");
    values.push(body.active ? 1 : 0);
  }

  if (fields.length === 0) {
    return NextResponse.json({ error: "Nothing to update." }, { status: 400 });
  }

  values.push(id);
  db.prepare(`UPDATE patients SET ${fields.join(", ")} WHERE id = ?`).run(...values);

  return NextResponse.json({ ok: true });
}
