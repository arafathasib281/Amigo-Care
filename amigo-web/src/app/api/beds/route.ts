import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "STAFF") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const beds = db
    .prepare(
      `SELECT b.*, p.id as patient_id, p.name as patient_name
       FROM beds b LEFT JOIN patients p ON p.bed_id = b.id AND p.active = 1
       ORDER BY b.ward, b.bed_label`
    )
    .all();
  return NextResponse.json({ beds });
}
