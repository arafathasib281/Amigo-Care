import { NextRequest, NextResponse } from "next/server";
import { db, insertId } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "STAFF") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const medicines = db.prepare("SELECT * FROM medicines ORDER BY name ASC").all();
  return NextResponse.json({ medicines });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "STAFF") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await req.json().catch(() => null);
  const name = body?.name?.toString().trim();
  const dosage = body?.dosage?.toString() || null;
  const notes = body?.notes?.toString() || null;
  if (!name) return NextResponse.json({ error: "Medicine name is required." }, { status: 400 });

  const result = db
    .prepare("INSERT INTO medicines (name, dosage, notes) VALUES (?, ?, ?)")
    .run(name, dosage, notes);
  return NextResponse.json({ medicine: { id: insertId(result), name, dosage, notes } });
}
