import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { createSessionToken, sessionCookieName } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const identifier = (body?.identifier ?? "").toString().trim();
  const password = (body?.password ?? "").toString();
  const role = body?.role === "PATIENT" ? "PATIENT" : "STAFF";

  if (!identifier || !password) {
    return NextResponse.json({ error: "Enter your login ID and password." }, { status: 400 });
  }

  if (role === "STAFF") {
    const user = db
      .prepare("SELECT * FROM staff_users WHERE email = ?")
      .get(identifier.toLowerCase()) as any;
    if (!user || !bcrypt.compareSync(password, user.password_hash)) {
      return NextResponse.json({ error: "Incorrect email or password." }, { status: 401 });
    }
    const token = await createSessionToken({ sub: String(user.id), role: "STAFF", name: user.name });
    const res = NextResponse.json({ ok: true, role: "STAFF", name: user.name });
    res.cookies.set(sessionCookieName(), token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } else {
    const patient = db
      .prepare("SELECT * FROM patients WHERE patient_code = ? AND active = 1")
      .get(identifier.toUpperCase()) as any;
    if (!patient || !bcrypt.compareSync(password, patient.password_hash)) {
      return NextResponse.json({ error: "Incorrect patient ID or password." }, { status: 401 });
    }
    const token = await createSessionToken({
      sub: String(patient.id),
      role: "PATIENT",
      name: patient.name,
    });
    const res = NextResponse.json({ ok: true, role: "PATIENT", name: patient.name });
    res.cookies.set(sessionCookieName(), token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  }
}
