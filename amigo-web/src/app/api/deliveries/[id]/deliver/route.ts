import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session || session.role !== "STAFF") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const id = Number(params.id);
  const delivery = db.prepare("SELECT * FROM deliveries WHERE id = ?").get(id) as any;
  if (!delivery) return NextResponse.json({ error: "Delivery not found." }, { status: 404 });
  if (delivery.status !== "ARRIVED") {
    return NextResponse.json(
      { error: "Amigo hasn't confirmed arrival at the bed yet." },
      { status: 400 }
    );
  }

  const now = new Date().toISOString();
  db.prepare("UPDATE deliveries SET status = 'DELIVERED', delivered_at = ? WHERE id = ?").run(
    now,
    id
  );
  db.prepare(
    `UPDATE robot_status SET status = 'IDLE', current_location = 'Charging Dock', active_delivery_id = NULL, updated_at = ? WHERE id = 1`
  ).run(now);

  const patient = db.prepare("SELECT * FROM patients WHERE id = ?").get(delivery.patient_id) as any;

  db.prepare(
    `INSERT INTO notifications (audience, type, message, patient_id, delivery_id) VALUES ('PATIENT', 'DELIVERED', ?, ?, ?)`
  ).run(
    `Your medicine has been delivered by Amigo. Please take it as prescribed.`,
    delivery.patient_id,
    id
  );
  db.prepare(
    `INSERT INTO notifications (audience, type, message, patient_id, delivery_id) VALUES ('STAFF', 'DELIVERED', ?, ?, ?)`
  ).run(
    `Delivery to ${patient?.name ?? "patient"} confirmed complete. Amigo is heading back to the dock.`,
    delivery.patient_id,
    id
  );

  return NextResponse.json({ ok: true });
}
