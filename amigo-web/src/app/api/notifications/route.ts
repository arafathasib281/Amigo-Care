import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (session.role === "STAFF") {
    const rows = db
      .prepare(
        `SELECT n.*, p.name as patient_name, p.patient_code
         FROM notifications n LEFT JOIN patients p ON n.patient_id = p.id
         WHERE n.audience = 'STAFF' ORDER BY n.created_at DESC LIMIT 50`
      )
      .all();
    return NextResponse.json({ notifications: rows });
  }

  const rows = db
    .prepare(
      `SELECT * FROM notifications WHERE audience = 'PATIENT' AND patient_id = ? ORDER BY created_at DESC LIMIT 50`
    )
    .all(Number(session.sub));
  return NextResponse.json({ notifications: rows });
}
