import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "PATIENT") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await req.json().catch(() => null);
  const currentPassword = body?.currentPassword?.toString() ?? "";
  const newPassword = body?.newPassword?.toString() ?? "";

  const patient = db.prepare("SELECT * FROM patients WHERE id = ?").get(Number(session.sub)) as any;
  if (!patient || !bcrypt.compareSync(currentPassword, patient.password_hash)) {
    return NextResponse.json({ error: "Current password is incorrect." }, { status: 401 });
  }
  if (newPassword.length < 6) {
    return NextResponse.json({ error: "New password must be at least 6 characters." }, { status: 400 });
  }

  db.prepare("UPDATE patients SET password_hash = ? WHERE id = ?").run(
    bcrypt.hashSync(newPassword, 10),
    patient.id
  );
  return NextResponse.json({ ok: true });
}
