import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { db, insertId } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "STAFF") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const q = req.nextUrl.searchParams.get("q")?.trim();

  let rows;
  if (q) {
    const like = `%${q}%`;
    rows = db
      .prepare(
        `SELECT p.*, b.bed_label, b.ward, b.rfid_tag_uid
         FROM patients p LEFT JOIN beds b ON p.bed_id = b.id
         WHERE p.active = 1 AND (p.name LIKE ? OR p.patient_code LIKE ? OR b.bed_label LIKE ?)
         ORDER BY p.admitted_at DESC`
      )
      .all(like, like, like);
  } else {
    rows = db
      .prepare(
        `SELECT p.*, b.bed_label, b.ward, b.rfid_tag_uid
         FROM patients p LEFT JOIN beds b ON p.bed_id = b.id
         WHERE p.active = 1
         ORDER BY p.admitted_at DESC`
      )
      .all();
  }
  return NextResponse.json({ patients: rows });
}

function genPatientCode() {
  const row = db.prepare("SELECT COUNT(*) as c FROM patients").get() as any;
  const next = 1001 + (row?.c ?? 0);
  return `P-${next}`;
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "STAFF") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await req.json().catch(() => null);
  const name = body?.name?.toString().trim();
  const age = Number(body?.age) || null;
  const gender = body?.gender?.toString() || null;
  const phone = body?.phone?.toString() || null;
  const conditionNotes = body?.conditionNotes?.toString() || null;
  const bedId = body?.bedId ? Number(body.bedId) : null;
  const password = body?.password?.toString() || "patient123";

  if (!name) {
    return NextResponse.json({ error: "Patient name is required." }, { status: 400 });
  }

  if (bedId) {
    const occupied = db
      .prepare("SELECT id FROM patients WHERE bed_id = ? AND active = 1")
      .get(bedId);
    if (occupied) {
      return NextResponse.json(
        { error: "That bed is already assigned to another patient." },
        { status: 409 }
      );
    }
  }

  const code = genPatientCode();
  const passwordHash = bcrypt.hashSync(password, 10);
  const result = db
    .prepare(
      `INSERT INTO patients (patient_code, name, age, gender, phone, condition_notes, password_hash, bed_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(code, name, age, gender, phone, conditionNotes, passwordHash, bedId);

  return NextResponse.json({
    patient: { id: insertId(result), patient_code: code, name },
    loginInfo: { patientCode: code, password },
  });
}
